import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,rm,symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {spawn,execFileSync} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'

test('local workspace and CLI integration',{timeout:12000},async t=>{
  const dir=await mkdtemp(tmpdir()+'/fold-')
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await writeFile(dir+'/codex',`#!/usr/bin/env node
if(process.argv.includes('--version')){console.log('fake');process.exit()}
let prompt=''
process.stdin.on('data',c=>prompt+=c).on('end',()=>{
  const mode=process.argv[process.argv.indexOf('--sandbox')+1]
  console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:mode+prompt}}))
  if(prompt==='wait')setInterval(()=>{},1000)
})
`,{mode:0o755})
  const git=(...args)=>execFileSync('git',args,{cwd:dir})
  git('init','-q','-b','main')
  git('add','codex')
  git('-c','user.name=Test','-c','user.email=test@localhost','-c','commit.gpgsign=false','commit','-qm','test')
  await writeFile(dir+'/codex','\n// update',{flag:'a'})
  await symlink('../',dir+'/outside')
  const port=20000+Math.floor(Math.random()*20000)
  const url='http://127.0.0.1:'+port
  const server=spawn(process.execPath,['server.js',dir],{env:{...process.env,PORT:port,PATH:dir+':'+process.env.PATH}})
  t.after(()=>server.kill())
  await once(server.stdout,'data')
  async function api(name,data={},origin=url){
    const r=await fetch(url+'/'+name,{method:'POST',headers:{origin,'x-fold':'1'},body:JSON.stringify(data)})
    if(!r.ok)throw Error(await r.text())
    return r.json()
  }
  await t.test('assets, Git changes and diff',async()=>{
    for(const path of ['/','/style.css','/app.js'])assert.equal((await fetch(url+path)).status,200)
    assert.equal((await api('workspace')).codex,'fake')
    assert.match(await api('diff',{path:'codex'}),/update/)
    assert.match(await api('read',{path:'codex'}),/update/)
  })
  await t.test('origin and path boundaries',async()=>{
    await assert.rejects(api('workspace',{},'https://example.org'))
    for(const path of ['../','.git','outside','.env'])await assert.rejects(api('list',{path}))
  })
  async function until(id,state){
    for(let i=0;i<80;i++){
      const task=await api('task',{id})
      if(task.state===state)return task
      await delay(40)
    }
    assert.fail(state)
  }
  await t.test('read-only, file references and event parsing',async()=>{
    const task=await api('start',{prompt:'test',files:['codex'],write:false})
    assert.match((await until(task.id,'done')).events[0].body,/read-only.*codex/)
  })
  await t.test('write mode, concurrency guard and cancellation',async()=>{
    const data={prompt:'wait',files:[],write:true}
    const {id}=await api('start',data)
    try{
      await assert.rejects(api('start',data))
      for(let i=0;i<40&&!(await api('task',{id})).events.length;i++)await delay(50)
      assert.match((await api('task',{id})).events[0].body,/workspace-write/)
    }finally{await api('stop',{id})}
    await until(id,'stopped')
  })
})
