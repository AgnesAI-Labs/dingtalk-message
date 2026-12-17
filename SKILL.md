---
name: dingtalk-message
description: 用钉钉发消息：选 Webhook 群机器人还是企业内部机器人，按消息类型组参数，读懂错误码，避开 Markdown 子集与频率限制的坑。
---

# 钉钉消息发送

## 先选通道

| 通道 | 适用 | 需要的凭证 | 能发什么 |
|------|------|-----------|---------|
| Webhook 群机器人 | 只往一个群推通知 | `access_token`，加了签名的再要 `secret`（SEC 开头） | text、markdown、link、actionCard、feedCard |
| 企业内部机器人 | 单聊批量或指定群会话 | `app_key`、`app_secret`、`robot_code` | 单聊 text/markdown/link/actionCard/file；群聊 text/markdown/link/actionCard/feedCard |

只要用户说的是「往某个群推个通知」，用 Webhook，最省事。
要私聊到人、要发文件、要按 openConversationId 指定群，才是企业内部机器人。

凭证从哪来：
- Webhook：钉钉群 > 群设置 > 智能群助手 > 添加自定义机器人 > 复制 Webhook 地址，地址里的 `access_token` 就是要填的值。开了「加签」才有 secret。
- 企业内部机器人：钉钉开放平台里自建应用的 AppKey / AppSecret，机器人详情里拿 robotCode。

插件不保存任何凭证，每次调用都要显式传入。不要把这些值写进消息正文、日志或提交的文件里。

## 请求长什么样

技能不代发请求，用宿主已有的终端工具按下面的形状发（`$TOKEN`、`$APP_KEY` 等替换成用户自己的值，不要把值写进文件或提交记录）。

**Webhook 文本 / Markdown**（`POST https://oapi.dingtalk.com/robot/send?access_token=$TOKEN`，`Content-Type: application/json; charset=utf-8`）：

```json
{"msgtype": "text", "text": {"content": "构建完成"}, "at": {"isAtAll": false}}
```

```json
{"msgtype": "markdown", "markdown": {"title": "发布提醒", "text": "#### v1.2.0\n> 已上线"}, "at": {"isAtAll": false}}
```

**Webhook 加签**：取毫秒时间戳 `ts`，对 `ts + "\n" + secret` 用 secret 做 HMAC-SHA256、base64 后 urlencode，请求地址追加 `&timestamp=$ts&sign=$sign`。

**企业内部机器人**：先 `GET https://oapi.dingtalk.com/gettoken?appkey=$APP_KEY&appsecret=$APP_SECRET` 拿 `access_token`（`errcode` 必须为 0），再带 `x-acs-dingtalk-access-token` 头请求：

```json
POST https://api.dingtalk.com/v1.0/robot/oToMessages/batchSend
{"robotCode": "$ROBOT_CODE", "userIds": ["user001"], "msgKey": "sampleText",
 "msgParam": "{\"content\":\"构建完成\"}"}
```

```json
POST https://api.dingtalk.com/v1.0/robot/groupMessages/send
{"robotCode": "$ROBOT_CODE", "openConversationId": "chatxxxx", "msgKey": "text",
 "msgParam": "{\"content\":\"大家好\"}"}
```

`msgKey` 取值：单聊 `sampleText`、`sampleMarkdown`、`sampleLink`、`sampleImage`、`sampleFile`、`sampleVoice`、`sampleActionCard`；群聊 `text`、`markdown`、`link`、`actionCard`、`feedCard`。`msgParam` 是一个 JSON **字符串**，不是嵌套对象。

**单聊发文件**：先 `POST https://oapi.dingtalk.com/media/upload?access_token=$TOKEN`（multipart：`media` 文件 + `type=file`）拿 `media_id`，再用 `sampleFile` 发 `{"mediaId": "...", "fileName": "报告.pdf"}`。

## 参数怎么组

共通字段：`msgType`、`content`、`title`、`url`、`picUrl`、`singleTitle`、`btnOrientation`、`buttons`、`links`、`atMobiles`、`atUserIds`、`atAll`。

- text：只给 `content`。正文里的字面量 `\n` 会转成换行，中文不用转义。
- markdown：`title`（会话列表里显示的标题）+ `content`（正文）。
- link：`title` + `content`（摘要）+ `url`（跳转地址），可选 `picUrl`。
- actionCard 单按钮：`title` + `content` + `singleTitle` + `url`。
- actionCard 多按钮：`title` + `content` + `buttons: [{ title, url }]`，可选 `btnOrientation`（`"0"` 竖排、`"1"` 横排）。Webhook 与群聊支持多按钮，单聊只支持单按钮。
- feedCard：`links: [{ title, messageURL, picURL? }]`，仅 Webhook 与群聊。
- @ 提醒：`atMobiles`（手机号数组）、`atUserIds`（userId 数组）、`atAll`。Webhook 的 link 与 feedCard 不支持 @。

单聊批量上限 100 个 userId，超了拆批。

## 钉钉 Markdown 只支持有限子集

支持：标题（`#`）、加粗（`**`）、链接 `[](url)`、图片 `![](url)`、无序列表、有序列表、引用。

不支持，不要用：分隔线 `---`、表格、代码块、行内代码、删除线、任务列表、斜体、嵌套列表。
插件会自动删掉 `---` 分隔线并压缩多余空行，其余不支持的语法不会报错，只会在客户端显示成纯文本。

## 出错怎么读

工具失败时返回带错误码的中文说明，按码定位：

- 40001：access_token 过期，核对 app_key/app_secret。
- 40004：robot_code 无效或机器人未启用。
- 40009：用户不在机器人可见范围。
- 40010：没建立单聊会话——让用户先给机器人发一条消息，这是钉钉的硬性前置条件。
- 40037：企业内部机器人发送过快（限每秒 20 次）。
- 300001：Webhook access_token 不对，重新从群设置复制。
- 310000：加签失败，secret 与创建机器人时不一致。
- 302503：Webhook 限速（每分钟 20 条），等一会儿或合并成一条。

网络层失败（超时、连不上、代理问题）会说明是请求哪个域名失败，检查网络后重发即可，不要靠改参数绕。

## 发送前的检查清单

1. 通道选对了吗（群通知 → Webhook；私聊或指定群会话 → 企业内部机器人）。
2. 必填齐全吗（Webhook 要 webhookToken；企业内部机器人要 appKey/appSecret/robotCode，单聊要 userIds，群聊要 conversationId）。
3. 消息类型与字段匹配吗（link 要 url，actionCard 要 singleTitle 或 buttons，feedCard 只要 links）。
4. 正文用了钉钉不支持的 Markdown 语法吗（表格、代码块尤其常见）。
5. 是不是要连发多条？先合并，避免撞上每分钟 20 条或每秒 20 次的限制。
