// Keep source transcription available to price/gift rules; show only useful product details.
export function conciseProductNote(note) {
  if (typeof note !== 'string') return '';
  const process = /裁[切图片]|切取|截图|录入|收录|转录|识别|核[实对]|辨[清认识]|推[定测断]|猜[测填造]|补绘|以.{0,16}(?:实物|现场|原帖|原图).{0,4}为准|以现场展示为主|示意|款号|编号|定价见|menu[- ]?\d|原[图帖文菜海陈活栏]|原摊宣|菜单|视频|正式[总摊]|本[篇条项图]|本作者细节图|此[条项图]|保留|合并|去重|叠放|遮挡|重复|不另计|不.{0,8}拆|未.{0,12}(?:注明|明确|明示|写|标|展示|提供|拆|将|把)|待.{0,5}(?:核|确认)|采用可读简称|人民币售价及换算|不纳入人民币预算|图[内中示片]|图.{0,12}(?:同一|一张|一件|一款)|是否.{0,16}(?:单独|拆买)|按.{0,12}(?:计算|记录)|对应角色图|角色.{0,8}(?:依据|可靠|小字)|尺寸.{0,8}(?:未列|读清)|当前图|仅标记|目标图案记录|同页|该页|页头|下半未完成|此企划作者标|标题称|未另列|正反.{0,5}展示|正背.{0,8}展示|小图.{0,10}面|两个人物各自|套内数量|底部赠品装饰|左侧.{0,20}右侧|画面包含|展示的.*逐项相加/;
  const chunks = note.split(/[。；;\n]+/).map(value => value.trim()).filter(Boolean);
  return [...new Set(chunks.map(value => value
    .replace(/^第\d+弹(?:第\d+页)?明确(?:写)?[“"]?/, '')
    .replace(/”$/, '')
    .replace(/正文明确|联合图明确|标题明确/g, '')
    .replace(/套内单款也另列|单款另列/g, '也可单买')
    .replace(/四张合购10元另列套组/g, '四张合购10元')
    .replace(/单个随机款另列偏好项/g, '也可盲抽')
    .replace(/^写这个是无料$/, '无料')
    .replace(/^原图(?:另写|明确|写明|标注|称|写)/, '')
    .replace(/^原帖(?:明确|写明|标注|称|写)/, '')
    .replace(/^(?:当前更新菜单：|二编更新菜单门槛为|最新完整菜单明确|菜单(?:明确包含|名为|列|标价|标|称))/, '')
    .replace(/^合摊满赠图：/, '合摊消费满')
    .replace(/（原帖）/g, '')
    .trim()).filter(value => value && !process.test(value)))].join('；');
}

export function productNoteText(product) {
  if (product.personalRecord || /^(?:wish|product)-/.test(product.id || '')) return product.note || '';
  return conciseProductNote(product.note);
}

export function isWholeSet(product) {
  if (product.saleUnit === 'set') return true;
  if (product.saleUnit === 'single' || product.saleUnit === 'random') return false;
  return /套[组装]|完整set|兄妹\s*set|全套|成套|一对|两款一套|\bset\b/i.test(`${product.name || ''} ${product.category || ''}`) || /^(?:套|对)$/.test(product.unit || '');
}

export function productGroupKeys(product, grouping, visibleCharacters, category) {
  if (grouping !== 'character') return [category];
  // A whole set stays one displayed product, while its full participant list
  // remains available to the individual character filters.
  if (isWholeSet(product) && visibleCharacters.length > 1) return ['多人套组'];
  return visibleCharacters.length ? visibleCharacters : [product.characterIdentification === 'not-applicable' ? '无角色图案' : product.characterIdentification === 'not-shown' ? '待公开' : '没认出来'];
}
