# 钉钉消息发送

一份可执行的钉钉发消息技能：讲清两条官方通道怎么选、每种消息类型要哪些字段、请求长什么样、错误码怎么读。

- **群自定义机器人 Webhook**：`https://oapi.dingtalk.com/robot/send?access_token=...`，支持加签（timestamp + HMAC-SHA256）。
- **企业内部机器人 OpenAPI**：`https://api.dingtalk.com/v1.0/robot/oToMessages/batchSend`（单聊批量，最多 100 人）与 `https://api.dingtalk.com/v1.0/robot/groupMessages/send`（群会话），token 由 `https://oapi.dingtalk.com/gettoken` 换取。

技能里保留的主机名、路径、`msgKey` 取值与错误码都来自钉钉已公开的接口文档。插件本身不联网、不存凭证、不写盘：真正的请求由宿主已有的终端工具按技能里的命令发出。

## 安装

```sh
agh plugins add dingtalk-message
```

## 使用

装好后直接问「往技术告警群发一条发布完成的通知」，技能会带你走完：确认通道、核对凭证、组参数、发请求、按错误码判断结果。

## 凭证从哪来

| 通道 | 需要 | 位置 |
|------|------|------|
| Webhook | `access_token`，可选加签 `secret`（SEC 开头） | 钉钉群 > 群设置 > 智能群助手 > 自定义机器人 |
| 企业内部机器人 | `app_key`、`app_secret`、`robot_code` | 钉钉开放平台自建应用 |

凭证不要写进消息正文、脚本文件或提交记录里。

## 主要限制

- Webhook 只支持群聊，每分钟最多 20 条；link 与 feedCard 不支持 @。
- 企业内部机器人单聊单次最多 100 人，发送上限每秒 20 次。
- 单聊要求用户先给机器人发过消息，否则错误码 40010。
- 钉钉 Markdown 只支持有限子集：不支持表格、代码块、删除线、分隔线。

## 许可

Apache-2.0，见 [LICENSE](./LICENSE)。
