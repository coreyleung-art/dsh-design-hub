/**
 * Mobile interaction templates — original, implementation-neutral flow specs.
 *
 * These are NOT copies of screenshots or proprietary design-kit files. They
 * encode reusable structures, states, platform adaptations and acceptance
 * checks so an agent can build a native-feeling flow with the Design Hub
 * mobile token pack. Every template can be read on its own or combined with
 * `design_mobile({ action: 'tokens', platformId })`.
 */
export const MOBILE_TEMPLATE_IDS = [
  'onboarding',
  'sign-in',
  'home-tabs',
  'list-detail',
  'settings',
  'bottom-sheet',
  'checkout',
  'feedback-states',
]

export const MOBILE_TEMPLATES = [
  {
    id: 'onboarding',
    name: '首次启动与引导',
    summary: '用少量页面说明价值、建立预期并在真正需要时申请权限；可跳过、可返回、状态可恢复。',
    keywords: ['引导', 'onboarding', 'welcome', '权限', '首启', '新手'],
    screens: [
      {
        id: 'welcome',
        name: '价值开场',
        goal: '用一句话与一个主行动解释产品能完成什么，不先索取账号或权限。',
        sections: [
          { name: '品牌区', components: ['BrandMark', 'Headline', 'SupportingCopy'], states: ['default', 'reduced-motion'] },
          { name: '行动区', components: ['PrimaryButton', 'TextButton'], states: ['default', 'pressed', 'disabled'] },
        ],
      },
      {
        id: 'steps',
        name: '分步说明（可选）',
        goal: '最多 3 步，每步只讲一个核心能力，并允许跳过。',
        sections: [
          { name: '进度', components: ['PaginationDots', 'SkipButton'], states: ['first', 'middle', 'last'] },
          { name: '内容', components: ['Illustration', 'Headline', 'BodyCopy'], states: ['default'] },
          { name: '操作', components: ['PrimaryButton', 'BackButton'], states: ['default', 'pressed', 'disabled'] },
        ],
      },
      {
        id: 'permission-priming',
        name: '权限准备（按需）',
        goal: '先解释为什么需要，再由用户主动触发系统权限对话框。',
        sections: [
          { name: '原因说明', components: ['PermissionCard', 'BenefitList'], states: ['default'] },
          { name: '决策', components: ['AllowButton', 'NotNowButton'], states: ['default', 'requesting', 'denied', 'granted'] },
        ],
      },
    ],
    components: ['BrandMark', 'Headline', 'PrimaryButton', 'TextButton', 'PaginationDots', 'Illustration', 'PermissionCard'],
    states: ['default', 'pressed', 'disabled', 'reduced-motion', 'requesting', 'denied', 'granted'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.brand', 'color.brand.on', 'text.title', 'text.body', 'space.md', 'space.lg', 'radius.md', 'touch.target.min', 'motion.standard'],
    a11y: ['每步有可朗读的标题与进度（如“第 2 步，共 3 步”）', '跳过与返回操作有明确可访问名称', '不靠颜色或动画传达进度', '权限被拒绝后仍可继续使用非依赖功能'],
    platformNotes: {
      ios: '使用系统提供的返回手势与按钮层级；权限请求前展示用途说明，拒绝后不要反复弹系统框。',
      android: '遵循平台返回行为与边到边布局；系统权限被永久拒绝时提供前往设置的说明，而不是循环请求。',
      harmonyos: '使用声明式页面路由与系统权限能力；权限说明与操作应随系统字号和深浅色自适应。',
    },
    acceptance: ['首屏主行动唯一', '最多 3 步且可跳过', '没有在解释价值前强制登录', '权限拒绝路径可恢复', '减少动态效果时页面仍完整可用'],
  },
  {
    id: 'sign-in',
    name: '登录与注册',
    summary: '在身份验证中给出清晰字段、错误、加载与恢复路径，优先减少输入并尊重平台凭据管理能力。',
    keywords: ['登录', '注册', 'sign in', 'sign up', 'otp', '验证码', 'auth', '认证'],
    screens: [
      {
        id: 'identifier',
        name: '身份输入',
        goal: '选择手机号、邮箱或平台账号登录，并清楚表明当前模式。',
        sections: [
          { name: '页头', components: ['NavigationTitle', 'CloseButton'], states: ['default'] },
          { name: '方式切换', components: ['SegmentedControl', 'ProviderButtons'], states: ['phone', 'email', 'third-party'] },
          { name: '字段', components: ['TextField', 'FieldLabel', 'InlineError'], states: ['default', 'focused', 'invalid', 'disabled'] },
          { name: '主操作', components: ['PrimaryButton'], states: ['default', 'submitting', 'disabled', 'error'] },
        ],
      },
      {
        id: 'verification',
        name: '验证或密码',
        goal: '输入验证码或密码，显示重发/找回，且不暴露账号是否存在。',
        sections: [
          { name: '验证输入', components: ['CodeInput', 'PasswordField', 'RevealButton'], states: ['default', 'focused', 'invalid', 'submitting'] },
          { name: '辅助操作', components: ['ResendButton', 'ForgotPasswordLink'], states: ['available', 'cooldown', 'sent'] },
          { name: '反馈', components: ['ErrorBanner', 'LoadingIndicator'], states: ['error', 'locked', 'offline'] },
        ],
      },
    ],
    components: ['NavigationTitle', 'TextField', 'FieldLabel', 'InlineError', 'PrimaryButton', 'CodeInput', 'PasswordField', 'ProviderButtons', 'ErrorBanner'],
    states: ['default', 'focused', 'invalid', 'submitting', 'disabled', 'locked', 'offline', 'success'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.brand.on', 'color.danger', 'color.focus', 'text.title', 'text.body', 'text.label', 'radius.md', 'space.md', 'touch.target.min', 'motion.fast'],
    a11y: ['每个输入框有持久标签，错误与字段关联并可由读屏读出的', '密码可见切换是带状态名称的按钮', '加载时保留上下文并阻止重复提交，状态变化可被播报', '触控目标不小于平台最小值，错误提示不只用颜色'],
    platformNotes: {
      ios: '优先支持系统密码自动填充与平台提供的凭据管理；键盘出现时主按钮仍可到达且不被遮挡。',
      android: '正确标注自动填充语义与输入类型；返回键关闭键盘或当前步骤的行为应可预测。',
      harmonyos: '按 ArkUI 表单语义设置输入类型与自动填充；系统字号放大时字段标签与错误不截断。',
    },
    acceptance: ['错误后可重试且不清空已填内容', '提交中防重复提交', '密码/验证码有明确输入要求', '第三方与普通登录失败都有反馈', '不通过错误文案泄露账号是否存在'],
  },
  {
    id: 'home-tabs',
    name: '首页与主导航',
    summary: '用稳定的底部/顶部导航承载 3–5 个顶级目的地，首页提供加载、空、错与离线状态，支持状态恢复。',
    keywords: ['首页', 'home', 'tabs', 'tabbar', '导航', '底部导航', '主界面'],
    screens: [
      {
        id: 'home',
        name: '主目的地',
        goal: '首屏给出当前最重要的信息与一个主要任务，不堆叠所有入口。',
        sections: [
          { name: '顶部栏', components: ['LargeTitle', 'IconButton', 'AvatarButton'], states: ['default', 'scrolled', 'loading'] },
          { name: '内容区', components: ['SummaryCard', 'SectionHeader', 'ListRow', 'Skeleton'], states: ['loading', 'ready', 'empty', 'error', 'offline'] },
          { name: '导航区', components: ['TabBar'], states: ['selected', 'unselected', 'badged'] },
        ],
      },
    ],
    components: ['LargeTitle', 'IconButton', 'SummaryCard', 'SectionHeader', 'ListRow', 'Skeleton', 'EmptyState', 'TabBar'],
    states: ['loading', 'ready', 'empty', 'error', 'offline', 'scrolled', 'selected', 'unselected'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.brand.on', 'color.danger', 'text.title', 'text.body', 'text.caption', 'space.md', 'radius.lg', 'elevation.1', 'touch.target.min', 'motion.fast'],
    a11y: ['当前选中的导航项同时有语义状态与视觉标记', '图标按钮有可访问名称，图标不只承担意义', '加载骨架不对读屏播报一堆空节点，完成后播报主要状态', '大字号下标题和操作按钮不遮挡内容'],
    platformNotes: {
      ios: '底部标签栏用于顶级目的地并保持选中态；避免在同一层级混用侧滑抽屉与标签栏。',
      android: '根据目的地数量选择导航栏或导航轨；系统返回在主目的地应退出或回到预期根页面。',
      harmonyos: '底部导航用于一级入口，保持各入口状态；多设备窗口变化时使用自适应布局而不是简单拉伸。',
    },
    acceptance: ['导航项 3–5 个且名称稳定', '切换目的地保留各自滚动/筛选状态', '首屏加载、空、错、离线都有可行动反馈', '导航图标触控区达到平台下限', '刷新/重试不丢失已有内容'],
  },
  {
    id: 'list-detail',
    name: '列表与详情',
    summary: '可搜索、筛选、下拉刷新与分页的列表，进入详情后返回保留位置与状态；处理长文本、空态和删除。',
    keywords: ['列表', '详情', 'list', 'detail', '搜索', '筛选', '刷新', '分页'],
    screens: [
      {
        id: 'list',
        name: '列表页',
        goal: '快速浏览与找回条目，筛选条件可见且可清除。',
        sections: [
          { name: '搜索与筛选', components: ['SearchField', 'FilterChips', 'SortMenu'], states: ['idle', 'typing', 'filtered', 'no-results'] },
          { name: '列表', components: ['ListRow', 'Thumbnail', 'StatusBadge', 'Skeleton'], states: ['loading', 'ready', 'refreshing', 'empty', 'error', 'offline'] },
          { name: '批量/新增', components: ['FloatingActionButton', 'SelectionBar'], states: ['hidden', 'visible', 'processing'] },
        ],
      },
      {
        id: 'detail',
        name: '详情页',
        goal: '完整呈现条目并提供主操作；返回时列表位置与筛选保持不变。',
        sections: [
          { name: '页头', components: ['BackButton', 'NavigationTitle', 'MoreMenu'], states: ['default', 'scrolled'] },
          { name: '主体', components: ['MediaHeader', 'TitleBlock', 'MetadataList', 'Description'], states: ['loading', 'ready', 'error', 'not-found'] },
          { name: '操作', components: ['PrimaryButton', 'SecondaryButton', 'ConfirmDialog'], states: ['default', 'submitting', 'success', 'error'] },
        ],
      },
    ],
    components: ['SearchField', 'FilterChips', 'ListRow', 'Skeleton', 'EmptyState', 'FloatingActionButton', 'BackButton', 'MetadataList', 'ConfirmDialog'],
    states: ['loading', 'ready', 'refreshing', 'empty', 'no-results', 'error', 'offline', 'not-found', 'submitting'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.danger', 'text.title', 'text.body', 'text.caption', 'space.md', 'space.sm', 'radius.md', 'touch.target.min', 'motion.fast'],
    a11y: ['列表行作为单一可操作目标，读屏顺序与视觉顺序一致', '下拉刷新提供等价的可触发按钮，不把仅有手势作为唯一入口', '删除/归档有确认或撤销，结果可被播报', '空结果说明当前筛选条件并提供清除入口'],
    platformNotes: {
      ios: '滑动行操作需有按钮等价入口；进入详情使用系统返回模式并保留滚动位置。',
      android: '预测性返回与系统返回手势不应意外丢失编辑内容；列表项使用标准点击语义。',
      harmonyos: '列表/详情页面栈与返回行为保持一致；不同窗口宽高下可采用分栏但不丢失选中项。',
    },
    acceptance: ['返回后列表滚动位置与筛选保留', '无结果与无数据是不同文案', '错误可重试，刷新失败不清空已加载内容', '破坏性操作有确认或撤销', '所有行操作不只依赖滑动或悬停'],
  },
  {
    id: 'settings',
    name: '设置',
    summary: '按用户任务分组的设置列表：即时生效项、保存项、危险操作和账户状态都清楚可辨。',
    keywords: ['设置', 'settings', '偏好', '账号', '开关', '通知', '隐私'],
    screens: [
      {
        id: 'overview',
        name: '设置总览',
        goal: '分组展示账户、通用、隐私与帮助，让每项的名称说明其影响。',
        sections: [
          { name: '页头', components: ['LargeTitle', 'BackButton'], states: ['default'] },
          { name: '分组列表', components: ['SettingsSection', 'SettingsRow', 'Switch', 'Chevron'], states: ['default', 'disabled', 'pending', 'error'] },
          { name: '危险区域', components: ['DestructiveRow', 'ConfirmDialog'], states: ['default', 'confirming', 'processing', 'done'] },
        ],
      },
    ],
    components: ['LargeTitle', 'SettingsSection', 'SettingsRow', 'Switch', 'Chevron', 'DestructiveRow', 'ConfirmDialog', 'Toast'],
    states: ['default', 'disabled', 'pending', 'error', 'confirming', 'done'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.danger', 'text.title', 'text.body', 'text.label', 'space.md', 'radius.md', 'touch.target.min', 'motion.fast'],
    a11y: ['每行有单一明确的可访问名称，副标题与状态关联而不覆盖名称', '开关同时提供开关角色与当前状态', '破坏性操作与普通操作在语义、文案和位置上区分', '关闭动态效果时布局与状态不变'],
    platformNotes: {
      ios: '分组列表使用系统设置模式的层级与返回；开关即时生效时给出结果反馈。',
      android: '使用标准开关与列表项语义，尊重系统字号与动态色；返回不丢失待保存设置。',
      harmonyos: '设置项采用清晰分组与开关状态；系统字体放大后副标题换行且触控区不缩小。',
    },
    acceptance: ['即时生效与需要保存的设置有区分', '保存失败保留用户输入并显示错误', '危险操作二次确认且可取消', '关闭/开启状态视觉与语义一致'],
  },
  {
    id: 'bottom-sheet',
    name: '底部动作面板与弹层',
    summary: '用于轻量选择、分享或确认的底部弹层/动作表：焦点捕获、可关闭、可滚动，危险操作有明确标记。',
    keywords: ['底部弹层', '动作表', 'bottom sheet', 'action sheet', 'modal', '弹窗', '分享'],
    screens: [
      {
        id: 'actions',
        name: '动作面板',
        goal: '列出 2–5 个清晰动作，支持取消与点外部关闭（破坏性场景除外）。',
        sections: [
          { name: '弹层头部', components: ['DragHandle', 'SheetTitle', 'CloseButton'], states: ['default', 'dragging'] },
          { name: '动作列表', components: ['ActionRow', 'Icon', 'DestructiveAction'], states: ['default', 'pressed', 'disabled', 'loading'] },
          { name: '确认/结果', components: ['ConfirmDialog', 'Toast'], states: ['confirming', 'success', 'error'] },
        ],
      },
    ],
    components: ['Sheet', 'DragHandle', 'SheetTitle', 'ActionRow', 'DestructiveAction', 'ConfirmDialog', 'Toast'],
    states: ['closed', 'opening', 'open', 'dragging', 'closing', 'pressed', 'disabled', 'loading', 'confirming'],
    tokens: ['color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.danger', 'text.title', 'text.body', 'text.label', 'radius.lg', 'space.md', 'shadow.overlay', 'touch.target.min', 'motion.standard'],
    a11y: ['打开后焦点进入弹层，关闭后回到触发元素', '背景内容不可聚焦或操作，弹层有读屏可辨认名称', '支持平台返回/取消关闭方式', '拖拽手势不是关闭弹层的唯一方式，拖拽手柄不应遮挡操作'],
    platformNotes: {
      ios: '使用系统 sheet / action sheet 的呈现与关闭语义；需要全屏任务时不要强塞进底部弹层。',
      android: '遵循 Material bottom sheet 的 dragging、scrim 与返回行为；避免遮挡系统导航区域。',
      harmonyos: '底部弹层要避开系统手势与安全区域，动画与关闭方式保持一致，背景不可误触。',
    },
    acceptance: ['从触发元素打开并可预测关闭', '危险动作与取消视觉/语义区分', '弹层内容超过高度可滚动且操作不被截断', '关闭后焦点回到触发位置'],
  },
  {
    id: 'checkout',
    name: '移动端结算',
    summary: '移动下单与支付：地址、商品、配送、支付、金额汇总与提交；强调安全区、总价一致和防重复提交。',
    keywords: ['结算', 'checkout', '支付', '订单', '购物车', '下单', 'pay'],
    screens: [
      {
        id: 'review',
        name: '确认订单',
        goal: '按决策顺序展示配送/自提、商品、优惠、支付与总价，让用户在提交前可核对。',
        sections: [
          { name: '地址/门店', components: ['AddressCard', 'StorePicker', 'RadioGroup'], states: ['default', 'editing', 'empty', 'unavailable'] },
          { name: '商品清单', components: ['LineItem', 'Stepper', 'RemoveButton'], states: ['default', 'updating', 'soldout'] },
          { name: '配送与优惠', components: ['TimeSlot', 'CouponRow', 'FeeRow'], states: ['default', 'unavailable', 'applied', 'invalid'] },
          { name: '支付方式', components: ['PaymentMethod', 'RadioGroup'], states: ['default', 'selected', 'error'] },
        ],
      },
      {
        id: 'submit',
        name: '金额与提交',
        goal: '固定底部提交栏显示总价和主操作，提交中锁定重复点击，失败可重试。',
        sections: [
          { name: '金额明细', components: ['OrderSummary', 'TotalPrice'], states: ['ready', 'updating', 'error'] },
          { name: '提交栏', components: ['SubmitBar', 'PrimaryButton'], states: ['idle', 'submitting', 'disabled', 'error', 'success'] },
          { name: '结果', components: ['SuccessReceipt', 'RetryBanner'], states: ['success', 'failed', 'pending'] },
        ],
      },
    ],
    components: ['AddressCard', 'LineItem', 'Stepper', 'TimeSlot', 'PaymentMethod', 'OrderSummary', 'SubmitBar', 'Toast', 'RetryBanner'],
    states: ['default', 'editing', 'updating', 'unavailable', 'soldout', 'submitting', 'error', 'success', 'pending'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.brand.on', 'color.danger', 'color.success', 'text.title', 'text.body', 'text.label', 'space.md', 'radius.md', 'shadow.overlay', 'touch.target.min', 'motion.fast'],
    a11y: ['金额与总计变化可被读屏获知且格式一致', '支付提交中防止重复提交并提供进度说明', '错误定位到对应区块并可重试', '底部提交栏不遮挡最后一项且避开系统安全区'],
    platformNotes: {
      ios: '底部结算栏遵守安全区并选择合适的系统键盘避让；使用系统手势返回前保护已填写订单。',
      android: '预测性返回不丢失订单编辑；底部操作与系统导航手势区保持距离并适配边到边布局。',
      harmonyos: '固定提交栏避开底部手势区域，ArkUI 布局在较窄窗口与较大字号下保持金额和按钮可见。',
    },
    acceptance: ['总价与明细一致且变化有反馈', '重复点击只提交一次', '支付失败或超时可重试且订单不重复', '未保存/离开有保护', '提交栏适配安全区和大字号'],
  },
  {
    id: 'feedback-states',
    name: '反馈、空态与离线',
    summary: '统一加载、空、错、离线、成功与 toast/snackbar 的反馈层级，任何状态都有下一步行动。',
    keywords: ['空状态', '错误', '加载', '离线', 'toast', 'snackbar', '反馈', 'empty', 'error'],
    screens: [
      {
        id: 'in-place',
        name: '页面内状态',
        goal: '区分无数据、无结果、加载失败与离线，并在原位置给出恢复方式。',
        sections: [
          { name: '加载', components: ['Skeleton', 'ProgressIndicator'], states: ['initial', 'refreshing', 'slow'] },
          { name: '空/错', components: ['EmptyState', 'ErrorState', 'OfflineBanner'], states: ['empty', 'no-results', 'error', 'offline'] },
          { name: '恢复', components: ['PrimaryButton', 'SecondaryButton'], states: ['default', 'retrying', 'disabled'] },
        ],
      },
      {
        id: 'transient',
        name: '瞬时反馈',
        goal: '成功、警告与撤销使用合适的瞬时层级，不遮挡重要内容与触控操作。',
        sections: [
          { name: '轻量反馈', components: ['Toast', 'Snackbar', 'UndoAction'], states: ['visible', 'dismissed', 'actioned', 'timeout'] },
          { name: '持续问题', components: ['Banner', 'InlineAlert'], states: ['visible', 'expanded', 'dismissed'] },
        ],
      },
    ],
    components: ['Skeleton', 'ProgressIndicator', 'EmptyState', 'ErrorState', 'OfflineBanner', 'Toast', 'Snackbar', 'Banner'],
    states: ['initial', 'refreshing', 'slow', 'empty', 'no-results', 'error', 'offline', 'retrying', 'visible', 'dismissed', 'actioned', 'timeout'],
    tokens: ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.danger', 'color.success', 'color.warning', 'text.body', 'text.caption', 'space.md', 'radius.md', 'shadow.overlay', 'motion.fast', 'motion.standard'],
    a11y: ['状态反馈可由读屏感知，但纯装饰性/toast 不抢焦点', '错误说明原因与可执行动作，不只说“出错了”', '撤销操作有足够停留时间，也可通过设置关闭自动消失', '颜色不是状态的唯一区分，图标配合文字'],
    platformNotes: {
      ios: '区分页面内状态、瞬时提示与模态警告的层级；轻量成功反馈避免使用阻塞性弹窗。',
      android: 'Snackbar 用于可撤销的轻量反馈，Banner/页面内状态用于持续问题；尊重系统减少动画设置。',
      harmonyos: '使用系统 Toast/弹窗能力时避免重复提示；适配深色模式、大字号与多设备宽度。',
    },
    acceptance: ['每种状态都有原因说明与下一步', '空数据与搜索无结果文案分开', '重试中防止重复操作并保留现有内容', 'toast 不遮挡主操作且不永久停留', '离线恢复后状态能自动或手动刷新'],
  },
]

const TEMPLATE_BY_ID = new Map(MOBILE_TEMPLATES.map((template) => [template.id, template]))

export function findMobileTemplate(id) {
  return typeof id === 'string' ? TEMPLATE_BY_ID.get(id) : undefined
}

export function listMobileTemplates() {
  return MOBILE_TEMPLATES.map((template) => ({
    id: template.id,
    name: template.name,
    summary: template.summary,
    keywords: template.keywords.slice(),
    tokens: template.tokens.slice(),
  }))
}

export function templateTokenSet(id) {
  const template = findMobileTemplate(id)
  if (template === undefined) return undefined
  return Array.from(new Set(template.tokens))
}
