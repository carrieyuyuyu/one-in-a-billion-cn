import { RegionDef, RegionId } from '../types/game';

export const REGIONS: RegionDef[] = [
  {
    id: 'zhongyuan',
    name: '中原腹地',
    shortName: '中原',
    ancientPlaces: ['河南仰韶村', '河南裴李岗', '郑州大河村', '洛阳二里头'],
    imperialPlaces: ['河南洛阳', '河南开封', '河南安阳', '河南南阳', '郑州管城'],
    modernPlaces: ['河南郑州', '河南洛阳', '河南开封', '河南南阳', '河南安阳']
  },
  {
    id: 'jiangnan',
    name: '吴越江南',
    shortName: '江南',
    ancientPlaces: ['浙江余姚河姆渡', '浙江余杭良渚', '江苏常州圩墩', '安徽含山凌家滩'],
    imperialPlaces: ['江苏苏州', '浙江杭州', '江苏南京', '江苏扬州', '安徽徽州', '浙江绍兴'],
    modernPlaces: ['上海', '江苏南京', '江苏苏州', '浙江杭州', '浙江宁波', '安徽合肥']
  },
  {
    id: 'bashu',
    name: '天府巴蜀',
    shortName: '巴蜀',
    ancientPlaces: ['四川广汉三星堆', '重庆巫山龙骨坡', '成都十二桥遗址', '四川资阳人遗址'],
    imperialPlaces: ['四川成都', '重庆巴郡', '四川眉山', '四川阆中', '四川宜宾'],
    modernPlaces: ['四川成都', '重庆', '四川绵阳', '四川宜宾', '四川乐山']
  },
  {
    id: 'lingnan',
    name: '百越岭南',
    shortName: '岭南',
    ancientPlaces: ['广东曲江马坝人遗址', '广西百色盆地', '广东英德牛栏洞', '福建昙石山'],
    imperialPlaces: ['广东广州', '广东潮州', '广东佛山', '广西桂林', '福建泉州', '福建福州'],
    modernPlaces: ['广东广州', '广东深圳', '广东佛山', '福建厦门', '广西南宁', '海南海口']
  },
  {
    id: 'guanzhong',
    name: '三秦关中',
    shortName: '关中',
    ancientPlaces: ['陕西蓝田人遗址', '西安半坡村', '陕西临潼姜寨', '陕西神木石峁'],
    imperialPlaces: ['陕西长安', '陕西咸阳', '陕西汉中', '陕西凤翔', '陕西延安'],
    modernPlaces: ['陕西西安', '陕西咸阳', '陕西宝鸡', '陕西汉中', '陕西延安']
  },
  {
    id: 'qilu',
    name: '海岱齐鲁',
    shortName: '齐鲁',
    ancientPlaces: ['山东泰安大汶口', '山东章丘龙山', '山东沂源猿人遗址', '山东临淄后李'],
    imperialPlaces: ['山东曲阜', '山东临淄', '山东济南', '山东青州', '山东登州'],
    modernPlaces: ['山东济南', '山东青岛', '山东烟台', '山东济宁', '山东潍坊']
  },
  {
    id: 'yanzhao',
    name: '幽燕燕赵',
    shortName: '燕赵',
    ancientPlaces: ['北京周口店龙骨山', '北京山顶洞', '河北阳原泥河湾', '河北武安磁山'],
    imperialPlaces: ['北京幽州', '河北正定', '河北邯郸', '河北保定', '山西太原', '山西平遥'],
    modernPlaces: ['北京', '天津', '河北石家庄', '河北保定', '山西太原', '河北唐山']
  },
  {
    id: 'jingchu',
    name: '云梦荆楚',
    shortName: '荆楚',
    ancientPlaces: ['湖北郧县人遗址', '湖北天门石家河', '湖南澧县彭头山', '江西万年仙人洞'],
    imperialPlaces: ['湖北荆州', '湖北江夏', '湖北襄阳', '湖南长沙', '江西南昌', '江西景德镇'],
    modernPlaces: ['湖北武汉', '湖南长沙', '湖北宜昌', '江西南昌', '江西景德镇']
  },
  {
    id: 'dongbei',
    name: '白山黑水',
    shortName: '东北',
    ancientPlaces: ['辽宁营口金牛山遗址', '辽宁建平喀左', '内蒙古赤峰红山', '吉林榆树人遗址'],
    imperialPlaces: ['辽宁沈阳', '辽宁辽阳', '黑龙江宁古塔', '吉林船厂', '河北承德'],
    modernPlaces: ['辽宁沈阳', '辽宁大连', '吉林长春', '黑龙江哈尔滨', '内蒙古呼和浩特']
  },
  {
    id: 'xibei',
    name: '河西大漠',
    shortName: '西北',
    ancientPlaces: ['甘肃秦安大地湾', '青海柳湾遗址', '新疆小河墓地', '宁夏水洞沟'],
    imperialPlaces: ['甘肃敦煌', '甘肃武威', '甘肃天水', '新疆疏勒', '宁夏兴庆'],
    modernPlaces: ['甘肃兰州', '新疆乌鲁木齐', '青海西宁', '宁夏银川', '甘肃敦煌']
  },
  {
    id: 'yungui',
    name: '西南彩云',
    shortName: '云贵',
    ancientPlaces: ['云南元谋盆地', '云南丽江人遗址', '贵州黔西观音洞', '云南晋宁石寨山'],
    imperialPlaces: ['云南大理', '云南昆明', '贵州贵阳', '云南丽江', '西藏拉萨'],
    modernPlaces: ['云南昆明', '云南大理', '贵州贵阳', '云南丽江', '西藏拉萨']
  },
  {
    id: 'gangaotai',
    name: '海隅港澳台',
    shortName: '港澳台',
    ancientPlaces: ['台湾长滨八仙洞', '台湾台东卑南', '香港南丫岛大湾', '澎湖七美遗址'],
    imperialPlaces: ['台湾台南府', '香港新安九龙', '广东香山濠镜', '台湾淡水厅'],
    modernPlaces: ['香港', '澳门', '台湾台北', '台湾台南', '台湾高雄']
  }
];

export const REGION_MAP: Record<RegionId, RegionDef> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r])
) as Record<RegionId, RegionDef>;
