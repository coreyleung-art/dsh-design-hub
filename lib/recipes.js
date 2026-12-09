/**
 * Page/component recipes — deterministic starting points for design_plan.
 *
 * A recipe is not a visual template. It is the structural, state, token and
 * acceptance checklist for a common product surface, so an agent can plan
 * without inventing the shape of the page from scratch.
 */
export const RECIPES = [
  {
    id: 'dashboard',
    name: '后台仪表盘',
    summary: '数据密集型 B2B 首屏：筛选、KPI、主图表/表格、活动与空态。',
    keywords: ['dashboard', '仪表盘', '后台', 'admin', 'analytics', '数据看板', '监控', 'b2b', '概览'],
    sections: [
      { name: '全局导航', purpose: '品牌、空间切换、主导航与账号', components: ['AppShell', 'Sidebar', 'Breadcrumb', 'AccountMenu'], states: ['expanded', 'collapsed'] },
      { name: '页头与筛选', purpose: '时间范围、维度筛选、刷新与导出', components: ['PageHeader', 'DateRange', 'FilterBar', 'ExportButton'], states: ['loading', 'active', 'disabled'] },
      { name: 'KPI 卡片', purpose: '3–5 个核心指标与环比', components: ['StatCard', 'TrendBadge', 'Skeleton'], states: ['default', 'loading', 'error'] },
      { name: '主数据区', purpose: '趋势图或明细表，支持钻取', components: ['ChartCard', 'DataTable', 'ColumnPicker', 'EmptyState'], states: ['loading', 'empty', 'error', 'partial'] },
      { name: '活动/洞察', purpose: '最近事件、异常与建议', components: ['ActivityList', 'InsightCard', 'Badge'], states: ['empty', 'unread'] },
    ],
    components: ['AppShell', 'Sidebar', 'PageHeader', 'FilterBar', 'StatCard', 'ChartCard', 'DataTable', 'EmptyState', 'Toast'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'radius.md', 'space.md', 'text.md', 'shadow.overlay'],
    states: ['default', 'loading', 'empty', 'error', 'partial', 'disabled'],
    a11y: ['表格有 caption/列头', '图表提供文本摘要', '筛选可用键盘操作', '刷新结果通过 aria-live 通知'],
    responsive: ['≥1024 侧栏常驻', '768–1023 侧栏收起', '<768 单列 + 横向滚动表格'],
    acceptance: ['首屏 3 秒内可读', 'KPI 有 loading/error', '表格空态有引导', '筛选条件可回显'],
  },
  {
    id: 'settings-form',
    name: '设置表单',
    summary: '账号/空间设置：分区、字段校验、保存栏与危险操作。',
    keywords: ['设置', 'settings', '表单', 'form', '账号', 'profile', '密码', '通知', '偏好'],
    sections: [
      { name: '页头', purpose: '标题、返回与保存状态', components: ['PageHeader', 'SaveStatus'], states: ['dirty', 'saving', 'saved', 'error'] },
      { name: '分区导航', purpose: '账号/安全/通知等分组', components: ['Tabs', 'AnchorNav'], states: ['active'] },
      { name: '字段区', purpose: '分组字段、帮助文本与校验', components: ['FormSection', 'Input', 'Select', 'Switch', 'AvatarUpload'], states: ['default', 'focus', 'invalid', 'disabled'] },
      { name: '危险操作', purpose: '删除账号/撤销访问，二次确认', components: ['DangerZone', 'ConfirmDialog'], states: ['idle', 'confirming', 'pending'] },
      { name: '保存栏', purpose: '固定底部，显示未保存与结果', components: ['StickySaveBar', 'Toast'], states: ['clean', 'dirty', 'saving', 'saved', 'error'] },
    ],
    components: ['PageHeader', 'Tabs', 'FormSection', 'Input', 'Select', 'Switch', 'ConfirmDialog', 'StickySaveBar', 'Toast'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'radius.md', 'space.md', 'text.md'],
    states: ['default', 'focus', 'invalid', 'disabled', 'dirty', 'saving', 'saved', 'error'],
    a11y: ['每个字段有 label', '错误与字段 aria-describedby 关联', '保存结果可被读屏感知', '危险操作焦点回到触发点'],
    responsive: ['表单最大宽度 640px', '<768 单列', '保存栏不遮挡最后一项'],
    acceptance: ['离开未保存有提示', '校验在提交前可见', '危险操作需二次确认'],
  },
  {
    id: 'data-table',
    name: '数据表格',
    summary: '列表/CRUD：筛选、排序、批量操作、分页与空/错态。',
    keywords: ['表格', 'table', '列表', 'list', 'crud', '批量', '筛选', '分页', '数据'],
    sections: [
      { name: '工具栏', purpose: '新建、导入、列设置', components: ['PageHeader', 'PrimaryAction', 'ColumnPicker'], states: ['default', 'disabled'] },
      { name: '筛选区', purpose: '搜索、状态、日期与已选条件', components: ['SearchInput', 'FilterBar', 'FilterChips'], states: ['empty', 'active'] },
      { name: '表格', purpose: '排序、选择、行操作与响应式', components: ['DataTable', 'Checkbox', 'RowActions', 'SortHeader'], states: ['loading', 'empty', 'error', 'selected'] },
      { name: '批量栏', purpose: '选中后的批量动作与计数', components: ['BulkBar'], states: ['hidden', 'visible'] },
      { name: '分页', purpose: '页码、每页条数、总数', components: ['Pagination'], states: ['default', 'disabled'] },
    ],
    components: ['DataTable', 'SearchInput', 'FilterBar', 'BulkBar', 'Pagination', 'EmptyState', 'ConfirmDialog'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'space.md', 'text.md'],
    states: ['loading', 'empty', 'error', 'selected', 'disabled'],
    a11y: ['表头与单元格语义正确', '批量选择有计数播报', '行操作可通过键盘访问', '空态与错误可聚焦'],
    responsive: ['<768 允许横向滚动并固定首列', '批量栏不遮挡分页'],
    acceptance: ['筛选与分页可回显', '空态提供主行动', '错误可重试', '批量操作有确认'],
  },
  {
    id: 'marketing-hero',
    name: '营销首屏',
    summary: '官网/落地页：价值主张、证明、功能、CTA 与页脚。',
    keywords: ['落地页', '官网', 'marketing', 'landing', 'hero', '营销', '产品页', '首页', '开发者'],
    sections: [
      { name: '导航', purpose: 'Logo、产品/定价/文档、登录与 CTA', components: ['TopNav', 'MobileMenu', 'Button'], states: ['scrolled', 'open'] },
      { name: 'Hero', purpose: '一句话价值、副文案、主/次 CTA、产品视觉', components: ['Hero', 'Badge', 'CTA', 'ProductScreenshot'], states: ['default'] },
      { name: '社会证明', purpose: '客户 Logo、指标、评价', components: ['LogoCloud', 'Metric', 'Quote'], states: ['loading'] },
      { name: '功能', purpose: '3–4 个能力点，配图或代码示例', components: ['FeatureGrid', 'CodeSample', 'Icon'], states: ['default'] },
      { name: '结尾 CTA', purpose: '再次转化与页脚', components: ['CTASection', 'Footer'], states: ['default'] },
    ],
    components: ['TopNav', 'Hero', 'CTA', 'LogoCloud', 'FeatureGrid', 'CodeSample', 'Footer'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.brand', 'radius.md', 'space.md', 'font.sans', 'text.md', 'shadow.overlay'],
    states: ['default', 'hover', 'focus-visible', 'mobile-menu'],
    a11y: ['一个 h1', 'CTA 文案可独立理解', '产品截图有 alt', '移动菜单可 Esc 关闭'],
    responsive: ['≥1024 双栏 Hero', '<768 单列、CTA 全宽', '图片使用 srcset'],
    acceptance: ['首屏 5 秒说清价值', '主 CTA 唯一', '移动端无横向滚动'],
  },
  {
    id: 'mobile-checkout',
    name: '移动端结算',
    summary: '下单/支付：地址、商品、配送、支付、汇总与确认。',
    keywords: ['结算', 'checkout', '购物车', '支付', '订单', 'mobile', '咖啡', '外卖', '小程序'],
    sections: [
      { name: '地址/自提', purpose: '配送方式、地址或门店', components: ['AddressCard', 'StorePicker', 'RadioGroup'], states: ['default', 'editing', 'empty'] },
      { name: '商品清单', purpose: '数量、规格、删除', components: ['LineItem', 'Stepper', 'RemoveButton'], states: ['default', 'updating', 'soldout'] },
      { name: '配送与时间', purpose: '时段、备注、费用', components: ['TimeSlot', 'Textarea', 'FeeRow'], states: ['default', 'unavailable'] },
      { name: '支付方式', purpose: '钱包/卡/到付', components: ['PaymentMethod', 'RadioGroup'], states: ['default', 'selected', 'error'] },
      { name: '金额汇总与确认', purpose: '明细、优惠、总价、提交', components: ['OrderSummary', 'Coupon', 'SubmitBar'], states: ['idle', 'submitting', 'error', 'success'] },
    ],
    components: ['AddressCard', 'LineItem', 'Stepper', 'TimeSlot', 'PaymentMethod', 'OrderSummary', 'SubmitBar', 'Toast'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'radius.md', 'space.md', 'text.md', 'motion.fast'],
    states: ['default', 'selected', 'submitting', 'error', 'success', 'soldout'],
    a11y: ['提交按钮 ≥44px', '金额变化可被读屏感知', '错误定位到字段', '支付中防止重复提交'],
    responsive: ['单列、底部固定提交栏', '安全区适配', '320px 不横向滚动'],
    acceptance: ['总价与明细一致', '支付失败可重试', '重复点击只提交一次'],
  },
  {
    id: 'empty-state',
    name: '空状态',
    summary: '无数据/无权限/搜索为空：解释、行动与帮助。',
    keywords: ['空状态', 'empty', 'onboarding', '引导', '无数据', '没有结果'],
    sections: [
      { name: '图标/插图', purpose: '轻量视觉，不喧宾夺主', components: ['EmptyIllustration'], states: ['default'] },
      { name: '标题与解释', purpose: '发生了什么、为什么', components: ['Heading', 'BodyText'], states: ['default'] },
      { name: '主/次行动', purpose: '创建、导入、清除筛选或联系支持', components: ['Button', 'Link'], states: ['default', 'hover', 'focus-visible'] },
      { name: '帮助', purpose: '文档、示例或权限说明', components: ['HelpLink', 'PermissionNote'], states: ['default'] },
    ],
    components: ['EmptyState', 'Button', 'HelpLink'],
    tokens: ['color.bg', 'color.fg', 'color.fg.muted', 'color.brand', 'space.md', 'text.md'],
    states: ['default', 'loading'],
    a11y: ['空状态标题进入焦点或 aria-live', '行动可键盘访问'],
    responsive: ['最大宽度 420px 居中', '移动端留白不小于 32px'],
    acceptance: ['说明原因', '给出下一步', '不只有“暂无数据”'],
  },
  {
    id: 'auth',
    name: '登录 / 注册',
    summary: '认证页：品牌区、表单、SSO、错误与找回。',
    keywords: ['登录', '注册', 'auth', 'sign in', 'signup', 'sso', '密码', '认证'],
    sections: [
      { name: '品牌区', purpose: '产品名、价值一句话、返回首页', components: ['BrandPanel', 'BackLink'], states: ['default'] },
      { name: '表单', purpose: '邮箱/密码或验证码，记住我', components: ['AuthForm', 'Input', 'PasswordToggle', 'Checkbox'], states: ['default', 'focus', 'invalid', 'submitting'] },
      { name: 'SSO', purpose: '企业 SSO / 第三方登录', components: ['SSOButtons', 'Divider'], states: ['default', 'loading'] },
      { name: '错误与帮助', purpose: '失败原因、重试、忘记密码', components: ['Alert', 'Link'], states: ['error', 'locked'] },
    ],
    components: ['AuthForm', 'Input', 'SSOButtons', 'Alert', 'Button'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'radius.md', 'space.md', 'text.md'],
    states: ['default', 'focus', 'invalid', 'submitting', 'error', 'locked'],
    a11y: ['表单有 label', '错误可被读屏', '密码可见切换有名称', '自动填充属性正确'],
    responsive: ['<768 隐藏品牌插图，单列表单', '表单最大宽度 400px'],
    acceptance: ['失败不泄露账号是否存在', '提交中禁用重复提交', '错误后可重试'],
  },
  {
    id: 'pricing',
    name: '定价页',
    summary: '套餐对比：计费切换、推荐档、功能矩阵与 FAQ。',
    keywords: ['定价', 'pricing', '套餐', 'plan', '订阅', '计费', '价格'],
    sections: [
      { name: '页头', purpose: '标题、计费周期切换', components: ['PageHeader', 'BillingToggle'], states: ['monthly', 'yearly'] },
      { name: '套餐卡', purpose: '3 档、推荐标记、CTA', components: ['PlanCard', 'Price', 'Badge', 'Button'], states: ['default', 'recommended', 'current'] },
      { name: '功能对比', purpose: '按能力分组，移动端折叠', components: ['ComparisonTable', 'Accordion'], states: ['expanded'] },
      { name: 'FAQ', purpose: '计费、退款、升级', components: ['Accordion'], states: ['open', 'closed'] },
    ],
    components: ['PlanCard', 'BillingToggle', 'ComparisonTable', 'Accordion', 'Footer'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'radius.md', 'space.md', 'text.md'],
    states: ['monthly', 'yearly', 'recommended', 'current', 'loading'],
    a11y: ['推荐档不只靠颜色', '价格变化可读', '对比表有表头'],
    responsive: ['≥1024 三列', '<768 单列并突出推荐档'],
    acceptance: ['价格与周期一致', '推荐档唯一', '升级路径清晰'],
  },
]

export function findRecipe(id) {
  return RECIPES.find((recipe) => recipe.id === id)
}

export function listRecipes() {
  return RECIPES.map((recipe) => ({ id: recipe.id, name: recipe.name, summary: recipe.summary }))
}

/** Keyword scoring; ties keep catalog order. Returns a recipe id. */
export function inferRecipe(brief) {
  const text = String(brief || '').toLowerCase()
  const strong = [
    { pattern: /登录|注册|认证|sso|sign\s?in|sign\s?up/, id: 'auth' },
    { pattern: /结算|checkout|购物车|支付|订单/, id: 'mobile-checkout' },
    { pattern: /定价|pricing|套餐|订阅|计费/, id: 'pricing' },
    { pattern: /设置|settings|账号|profile|偏好/, id: 'settings-form' },
    { pattern: /仪表盘|dashboard|数据看板|监控|概览/, id: 'dashboard' },
    { pattern: /表格|列表|批量|crud|分页/, id: 'data-table' },
    { pattern: /落地页|营销|官网|hero|landing|产品页/, id: 'marketing-hero' },
    { pattern: /空状态|无数据|empty/, id: 'empty-state' },
  ]
  for (const rule of strong) {
    if (rule.pattern.test(text)) return rule.id
  }
  let best = { id: 'dashboard', score: 0 }
  for (const recipe of RECIPES) {
    let score = 0
    for (const keyword of recipe.keywords) {
      if (text.includes(keyword.toLowerCase())) score += keyword.length >= 2 ? 2 : 1
    }
    if (score > best.score) best = { id: recipe.id, score }
  }
  return best.id
}
