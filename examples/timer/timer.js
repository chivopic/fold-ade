const button = document.querySelector('button')
const display = document.querySelector('output')
let remaining = 1500
let timer

button.onclick = () => {
  if (timer) {
    clearInterval(timer)
    timer = null
    button.textContent = '继续'
    return
  }
  button.textContent = '暂停'
  timer = setInterval(() => {
    remaining--
    display.value = [Math.floor(remaining / 60), remaining % 60]
      .map(n => String(n).padStart(2, '0')).join(':')
    if (!remaining) {
      clearInterval(timer)
      timer = null
      remaining = 1500
      button.textContent = '重新开始'
    }
  }, 1000)
}
