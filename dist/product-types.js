// Browsing groups follow the broader categories used by the March 7th catalogue.
// Source categories stay on the products for searches, backups and merchandise rules.
export const productTypeGroups = [
  '徽章', '色纸', '亚克力 / 摆件', '纸片', '毛绒', '挂件',
  '服饰配件', '生活用品', '书刊', '书签', '套组', '其他'
];

const sourceTypesByGroup = {
  '徽章': ['徽章', '吧唧'],
  '色纸': ['色纸'],
  '亚克力 / 摆件': ['亚克力 / 摆件', '亚克力', '亚克力摆件', '亚克力摇摇乐', '亚克力砖', '立牌', '摆件', '拍照道具', '打卡棒'],
  '纸片': ['纸片', '卡片', '明信片', '拍立得／卡片', '拍立得', '贴纸', '透卡', '纸品', '折页', '相纸', '票根', '图纸', '方卡', '红包', '海报', '海报／挂画'],
  '毛绒': ['毛绒', '抱枕', '手偶'],
  '挂件': ['挂件', '钥匙扣'],
  '服饰配件': ['服饰配件', '包袋', '卡包', '卡套', '服饰', '服装', '发夹', '饰品', '帆布袋'],
  '生活用品': ['生活用品', '杯垫', '鼠标垫', '挂画', '冰箱贴', '文具', '纸袋', '键帽', '装饰画', '收纳', '文件夹', '桌垫', '印章', '扇子', '日历', '收纳包', '毛巾', '手机支架', '卡册'],
  '书刊': ['书刊', '图集', '画册', '册本', '杂志'],
  '书签': ['书签'],
  '套组': ['套组', '套装'],
  '其他': ['其他', '其他制品', '筹码', '签绘', '活动', '麻将', '唱片', '满赠', '无料', '待分类', '个人心愿']
};
const sourceTypeIndex = new Map(Object.entries(sourceTypesByGroup).flatMap(([group, types]) => types.map(type => [type, group])));

export function productTypeGroup(product) {
  const category = typeof product?.category === 'string' ? product.category.normalize('NFKC').trim() : '';
  const name = typeof product?.name === 'string' ? product.name.normalize('NFKC') : '';
  const group = sourceTypeIndex.get(category) || sourceTypeIndex.get(category.replace(/\//g, '／')) || '其他';

  // A set remains a set even when its title names one of its component products.
  // Unclassified and acquisition-only source labels do not imply a physical type.
  if (group === '套组' || group === '其他') return group;

  // Only explicit materials in appropriate source categories override the group.
  if (['挂件', '钥匙扣', '冰箱贴', '生活用品'].includes(category) && /亚克力/.test(name) && /挂件|钥匙扣|冰箱贴/.test(name)) return '亚克力 / 摆件';
  if (['挂件', '钥匙扣', '包袋', '服饰配件', '生活用品', '收纳包'].includes(category) && /毛绒|棉花|水晶绒/.test(name) && /挂件|钥匙扣|玩偶|娃娃|抱枕|手偶|包/.test(name)) return '毛绒';

  // Containers and books are classified by use, not by the shared character “卡”.
  if (['卡册', '册本', '画册', '书刊'].includes(category) && /集章|打卡册|折页册/.test(name)) return '纸片';
  if (category === '包袋' && /纸袋/.test(name)) return '生活用品';
  if (['海报', '海报／挂画', '海报/挂画'].includes(category) && /挂画|挂布|画布|装裱画|帆布画/.test(name)) return '生活用品';
  return group;
}
