import './harness.css'
import { icon } from './icons.js'
import { lineIcon, skinTools } from './skin-tools.js'

const whale = `<svg aria-hidden="true" viewBox="0 0 32 24" width="25" height="20">
  <path fill="currentColor" fill-rule="evenodd" d="M22.7 9.2C21.1 6.6 21 4 23 1.7c.5 2 1.7 3.1 3.8 3.7C28.9 3.5 30 3.9 32 4c-.4 3-1.8 4.8-5.6 5.2-.7 4.4-2 7.4-5.1 9.5l2.7 3.5-6.5-1.9C9.7 23.3 2 18.8 1.3 12.2.2 4 8.9 1.3 16 6.5c2.5 1.8 5.3 4.7 6.7 2.7ZM4.5 8.3c.5 5 4.5 10.4 10.5 10.3-1.8-1.5-3.7-5.7-6-7.6-1.5-1.4-3-2.1-4.5-2.7Zm8.7 1.2a1 1 0 1 0 2 0 1 1 0 1 0-2 0Z"/>
</svg>`
export function mountHarness() {
  const {insert,swap,placeholder,cleanup} = skinTools()
  swap('#switchStyle', whale + '<span>deepseek</span><b>HARNESS</b>' + icon('down'))
  insert('#scrollSide nav', `<button class="ds-new" data-action="new">${icon('chat')}新会话</button>
    <button class="ds-nav" data-action="plugins">${icon('puzzle')}插件</button>
    <button class="ds-nav" data-action="auto">${lineIcon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2')}自动化任务</button>`, true)
  insert('#shelf', `<button class="ds-folder" data-action="pinToggle">${icon('folderOpen')}默认工作区</button>`)
  insert('#switchShelf', `<button title="搜索会话" data-action="search">${icon('search')}</button>`,true)
  swap('#tools .access',lineIcon('M12 2 4 5v6q0 7 8 11l3-2M20 10V5l-8-3M9 11l3 3 4-4M16 17l2 2 4-5')+'工作区内修改'+icon('down'))
  placeholder('描述你想要构建的内容，/调用指令，@文件或对话')
  return cleanup
}
