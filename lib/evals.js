/**
 * Six benchmark briefs and a deterministic rubric. This is the design-quality
 * eval set: it checks that design_plan produces a decision, a page spec and a
 * validation path — not that the prose sounds nice.
 */
import { buildPlan } from './plan.js'

export const EVAL_BRIEFS = [
  {
    id: 'dashboard-b2b',
    brief: '给一个 B2B 数据分析后台做仪表盘，React，需要暗色模式，数据密集',
    expectedRecipe: 'dashboard',
    expectedSystems: ['antd', 'mui', 'carbon'],
    expectedPlatform: 'web',
  },
  {
    id: 'marketing-ai',
    brief: '做一个面向开发者的 AI 产品落地页，营销首屏，React + Tailwind，极简风格',
    expectedRecipe: 'marketing-hero',
    expectedSystems: ['shadcn', 'tailwind'],
    expectedPlatform: 'web',
  },
  {
    id: 'settings-vue',
    brief: 'Vue 3 中后台的账号设置表单，含头像、密码、通知',
    expectedRecipe: 'settings-form',
    expectedSystems: ['element-plus', 'arco'],
    expectedPlatform: 'web',
  },
  {
    id: 'checkout-mobile',
    brief: '移动端咖啡店结算页，Vue，品牌色 #14532d',
    expectedRecipe: 'mobile-checkout',
    expectedSystems: ['vant'],
    expectedPlatform: 'mobile',
  },
  {
    id: 'table-saas',
    brief: 'SaaS 客户列表数据表格，含筛选、批量操作、空状态，React',
    expectedRecipe: 'data-table',
    expectedSystems: ['antd', 'mui', 'mantine'],
    expectedPlatform: 'web',
  },
  {
    id: 'auth-b2b',
    brief: 'B2B 登录页，邮箱 + 企业 SSO，Vue',
    expectedRecipe: 'auth',
    expectedSystems: ['element-plus', 'arco'],
    expectedPlatform: 'web',
  },
]

const CHECKS = [
  {
    id: 'system',
    points: 20,
    run: (plan, item) => {
      const id = plan.decision?.system?.id
      return { pass: typeof id === 'string' && item.expectedSystems.includes(id) && String(plan.decision.system.why || '').length > 4, detail: 'system=' + String(id) }
    },
  },
  {
    id: 'recipe',
    points: 15,
    run: (plan, item) => ({ pass: plan.recipe?.id === item.expectedRecipe, detail: 'recipe=' + String(plan.recipe?.id) }),
  },
  {
    id: 'sections',
    points: 15,
    run: (plan) => {
      const sections = Array.isArray(plan.pageSpec?.sections) ? plan.pageSpec.sections : []
      return { pass: sections.length >= 3 && sections.every((section) => Array.isArray(section.components) && section.components.length > 0), detail: 'sections=' + sections.length }
    },
  },
  {
    id: 'states',
    points: 10,
    run: (plan) => ({ pass: Array.isArray(plan.pageSpec?.states) && plan.pageSpec.states.length >= 3, detail: 'states=' + String(plan.pageSpec?.states?.length ?? 0) }),
  },
  {
    id: 'a11y',
    points: 10,
    run: (plan) => ({ pass: Array.isArray(plan.pageSpec?.a11y) && plan.pageSpec.a11y.length >= 4, detail: 'a11y=' + String(plan.pageSpec?.a11y?.length ?? 0) }),
  },
  {
    id: 'responsive',
    points: 10,
    run: (plan) => ({ pass: Array.isArray(plan.pageSpec?.responsive) && plan.pageSpec.responsive.length >= 2, detail: 'responsive=' + String(plan.pageSpec?.responsive?.length ?? 0) }),
  },
  {
    id: 'tokens',
    points: 10,
    run: (plan) => ({
      pass: plan.decision?.tokens?.sourceSystem === plan.decision?.system?.id && Array.isArray(plan.next) && plan.next.some((step) => step.tool === 'design_bridge'),
      detail: 'format=' + String(plan.decision?.tokens?.format),
    }),
  },
  {
    id: 'risks',
    points: 5,
    run: (plan) => ({ pass: Array.isArray(plan.decision?.risks) && plan.decision.risks.length > 0 && Array.isArray(plan.pageSpec?.openQuestions) && plan.pageSpec.openQuestions.length > 0, detail: 'risks=' + String(plan.decision?.risks?.length ?? 0) }),
  },
  {
    id: 'platform',
    points: 5,
    run: (plan, item) => ({ pass: plan.platform === item.expectedPlatform, detail: 'platform=' + String(plan.platform) }),
  },
]

export function scorePlan(plan, item) {
  const checks = CHECKS.map((check) => {
    let result = { pass: false, detail: 'not-run' }
    try {
      result = check.run(plan, item)
    } catch (error) {
      result = { pass: false, detail: String(error && error.message ? error.message : error) }
    }
    return { id: check.id, points: check.points, earned: result.pass ? check.points : 0, pass: result.pass, detail: result.detail }
  })
  const score = checks.reduce((sum, check) => sum + check.earned, 0)
  return {
    score,
    max: 100,
    passed: score >= 70,
    checks,
    issues: checks.filter((check) => !check.pass).map((check) => check.id + ': ' + check.detail),
  }
}

export function runEval(item) {
  const plan = buildPlan({ brief: item.brief })
  if (plan.ok !== true) {
    return { id: item.id, score: 0, passed: false, issues: [plan.error], plan }
  }
  const result = scorePlan(plan, item)
  return { id: item.id, score: result.score, passed: result.passed, checks: result.checks, issues: result.issues, plan }
}

export function runAllEvals() {
  return EVAL_BRIEFS.map(runEval)
}
