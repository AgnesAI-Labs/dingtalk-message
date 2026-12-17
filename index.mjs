// Agnes community plugin: 钉钉消息发送。
//
// 上游是一份「技能 + Python 脚本」的组合：脚本本身只是把固定参数拼成钉钉官方
// 接口请求（群自定义机器人 Webhook：oapi.dingtalk.com/robot/send，加签用
// timestamp + HMAC-SHA256；企业内部机器人 OpenAPI：api.dingtalk.com/v1.0/robot/
// oToMessages/batchSend 与 /v1.0/robot/groupMessages/send，token 走
// oapi.dingtalk.com/gettoken）。真正的动作发生在调用方进程里，凭证属于用户自己
// 的钉钉后台，插件不代持令牌、不联网、不落盘。
//
// 因此这里把「选哪个通道、参数怎么组、请求长什么样、错误码怎么读」整理成一份
// 可直接执行的技能，由宿主已有的终端工具按技能里的命令发请求。技能里保留的
// 主机名、路径、msgKey 取值与错误码都来自钉钉已发布的接口文档，未做改写。

import { readFileSync } from 'node:fs'

const SKILL_PATH = new URL('./SKILL.md', import.meta.url)

const SKILL_DESCRIPTION =
  '用钉钉发消息：选 Webhook 群机器人还是企业内部机器人，按消息类型组参数，读懂错误码，避开 Markdown 子集与频率限制的坑。'

export const main = {
  inject: ['skills'],
  apply(ctx) {
    const body = readFileSync(SKILL_PATH, 'utf8')
    ctx.skills.register({
      name: 'dingtalk-message',
      description: SKILL_DESCRIPTION,
      body,
    })
  },
}
