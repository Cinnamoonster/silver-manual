// Only loaded by the isolated browser test. Synthetic replies never enter the app bundle.
import assert from 'node:assert/strict'
export async function checkPlanner(p, shot) {
  const button = (name) => p.getByRole('button', { name, exact: true }).first().click()
  const field = (label, value) => p.getByLabel(label, { exact: true }).fill(value)
  const text = (name) => p.getByText(name, { exact: true }).first().click()
  let count = 0
  const url = new URL('/v1', p.url()).href
  await p.route(url + '/chat/completions', async (route) => {
    const body = route.request().postDataJSON()
    assert.equal(body.model, 'protocol-fixture')
    const n = ++count,
      history = body.messages
    const tools = history.filter((m) => m.role === 'tool').map((m) => JSON.parse(m.content))
    function result(i) {
      return tools[i].value.content
    }
    const tool = body.tools?.[0].function
    let reply = '',
      calls = []
    if (n === 1) reply = 'OK'
    if (n === 2)
      calls = [['capability_echo', { nonce: history.at(-1).content.match(/nonce 为 ([\w-]+)/)[1] }]]
    if (n === 3) reply = JSON.stringify(tools[0].value)
    if (n === 4) calls = [['capability_echo', { nonce: tool.parameters.properties.nonce.enum[0] }]]
    if (n === 5)
      reply = JSON.stringify({ nonce: body.response_format.json_schema.schema.properties.nonce.enum[0] })
    if (n === 6)
      calls = [
        ['read_roll_context', {}],
        [
          'request_missing_information',
          {
            questions: [
              {
                field_path: 'goal',
                question: '本次仅用于空罐测试吗？',
                reason: '核对演练范围',
                blocking: true,
                answer_type: 'text',
              },
            ],
          },
        ],
      ]
    if (n === 7) {
      assert(JSON.stringify(body).includes('仅空罐测试'))
      calls = [
        ['read_roll_context', {}],
        ['read_chemistry_equipment', {}],
        ['search_recipe_versions', {}],
      ]
    }
    if (n === 8) {
      const recipe_version_id = result(2)[0].id
      const input_snapshot_id = JSON.parse(
        history.find((m) => m.content?.includes('任务数据 ')).content.split('任务数据 ')[1],
      ).input_snapshot_id
      calls = [
        ['read_recipe_version', { recipe_version_id }],
        ['check_applicability', { input_snapshot_id, recipe_version_id }],
        ['read_source_assertions', { assertion_ids: result(0).assertion_ids.slice(0, 1) }],
      ]
    }
    if (n === 9) {
      assert(result(5)[0].locator)
      reply = JSON.stringify({
        ...result(3).proposal_template,
        explanation: '协议替身 · 仅校验空罐记录，未连接真实模型。',
      })
    }
    await route.fulfill({
      json: {
        id: 'synthetic-' + n,
        usage: { prompt_tokens: 200, completion_tokens: 150 },
        choices: [
          {
            finish_reason: calls.length ? 'tool_calls' : 'stop',
            message: {
              role: 'assistant',
              content: reply || null,
              ...(calls.length
                ? {
                    tool_calls: calls.map(([name, arg], i) => ({
                      id: 't' + n + '-' + i,
                      type: 'function',
                      function: { name, arguments: JSON.stringify(arg) },
                    })),
                  }
                : {}),
            },
          },
        ],
      },
    })
  })
  await button('返回')
  await text('这一卷')
  await text('ILFORD HP5 Plus')
  await text('自定义实验')
  await button('＋ 录入完整配方')
  await button('保存为独立实验版本')
  await p.getByText('请写明名称', { exact: false }).waitFor()
  await field('配方名称', '空罐测试 · 无化学用途')
  await field('作者', '本地测试者')
  await text('手动倒置')
  await field('完整流程与适用条件', '仅空罐动作演练，不使用胶片与药液')
  await field('操作名称', '模拟动作')
  await field('工作液名称', '模拟液')
  await field('目标时长（秒）', '8')
  await field('目标温度（°C）', '1')
  await field('测温位置', '模拟测点')
  await text('注入完成')
  await text('开始排出')
  await field('终止条件', '模拟排液')
  await field('搅拌要求', '模拟轻转')
  await field('检查与记录要求', '不装片')
  await field('光照要求', '空罐')
  await button('保存为独立实验版本')
  await button('手动审阅')
  await p.getByText('返回补充条件').waitFor()
  await button('返回')
  await text('设备与药液 · 待记录')
  await field('设备名称', '空罐')
  await field('最低用液量（ml）', '1')
  await field('罐容量（ml）', '5')
  await field('温控和测量条件', '模拟')
  await button('存为常用设备预设')
  await p.getByText('已将「空罐」存为常用设备', { exact: true }).waitFor()
  await field('套药版本及批次', '空罐测试')
  await field('稀释方式（填原液、即用、水或数字＋数字，原液份数在前）', '无')
  await field('本次用量（ml）', '2.5')
  await button('手动审阅')
  await p.getByText('选定计划，进入准备').waitFor()
  await shot('12-manual')
  await button('返回')
  await button('设置模型服务')
  await field('服务名称', '协议替身（仅测试）')
  await field('API 地址', url)
  await field('模型名称', 'protocol-fixture')
  await text('可信局域网')
  await text('无鉴权')
  await button('保存服务配置')
  await button('检测连接与能力')
  await p.getByText('通过', { exact: true }).nth(4).waitFor()
  await button('返回')
  await button('授权本次查证')
  await p.getByText('需要补充', { exact: true }).waitFor()
  await button('返回')
  await text('ILFORD HP5 Plus')
  await field('补充或修订要求', '仅空罐测试')
  await button('授权并继续查证')
  await button('查看提案 · 可供审阅')
  await shot('13-test-proposal')
  await button('选定计划，进入准备')
  await p.getByText('进入冲洗工作台').waitFor()
  assert.equal(count, 9)
  console.log(
    'manual blocked then ready; 9 synthetic Chat Completions requests, resumed, selected and preflight',
  )
}
