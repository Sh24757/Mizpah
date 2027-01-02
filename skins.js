// 皮肤：每个角色自己选一种画法（存在这台设备 localStorage 的 msj_skin_角色id）。
// art = 立绘纸片人（有立绘的角色才有）；pixel = 像素小人；smooth = 平滑矢量小人；classic = 默认的经典造型（classic.js，旧版动作）。
// 有立绘的角色默认立绘；没有的默认照以前的「画风 / 动作」设置。
import { OPTIMIZED_LOOKS } from "./costumes.js?v=1798912574";
import { ART, ANIM } from "./art.js?v=1798912574";
import { pixelOn, animNew } from "./pixel.js?v=1798912574";

import { ILLUSTRATED_LOOKS } from "./illustrated-looks.js?v=1798912574";
import { CHARACTERS, costOf, heroCost } from "./characters.js?v=1798912574";
import { tune, said } from "./tune.js?v=1798912574";
import { FRAME_SKINS_OPEN } from "./switches.js?v=1798912574";

/* 平滑、像素两款皮肤里每个人的样子（画法在 rig-looks.js） */
const LOOK_TEXT = {
  lenie: "套着大一号的外套，浅色头发乱糟糟的，斜挎着小包", weijie: "一身蓝长衣，束着白发，浅色围巾拖在身后", selians: "全盔板甲，披着破旧的暗红披风，盔顶一簇红缨",
  ximeng: "一头往后吹的乱发，穿绿猎装，背着红羽箭袋，衣角缝着一块旧布", xiancai: "扎着高马尾，系橙色发带，手里两把短刀，腰上挂着记录", yanxin: "一脸修短的络腮胡，肩上扣着一块錾了回纹的金甲，系着赭金色长腰带，拄一把山里凿出来的石剑",
  chaolin: "深青色短发里露出一对尖耳朵，披着浪花边的短披风，手里一根玉头潮杖", tengxi: "两个发髻各夹一片叶子，穿一身叶子裙", chenluo: "一头睡乱了的黑发，戴着金边单片镜，披沙金色披肩，手里总托着那本神阶书",
  kairi: "尖耳朵、长头发，戴金冠披绿袍", gaoerde: "半张脸遮着旧面具，一手长盾一手短矛", pulis: "穿着一块块缝起来的百衲衣，剑像一根穿着红线的针", meimo: "一身溅了墨点的蓝布长衫，背上捆着一摞书，最外面那本烧焦了一角，提着一支大笔", yangu: "戴一顶竹斗笠，陶红短褂挽着袖子，腰上挂着酒葫芦，一边肩上留着块小石甲，手里那把旧刀没有护手",
  xiling: "一头浅色乱发，金色长袍外面披着那件百衲衣，拄一根弯头拐杖",
  feier: "白头发往后拢，长眉毛耷拉着；深蓝长衣滚着旧金边，腰上一串门钥匙，一手拄拐杖，一手提着一盏老在抖的灯",
  luoyin: "松松拢在脑后的头发，鬓角一绺早白，耳朵上夹着半截粉笔；米白衬衣套着砖红旧马甲，腰上一个鼓鼓的大钱袋，手里一把戒尺",
  beike: "一头沙金短发，青灰棉甲外面套着米白罩衣，灯火色的围巾，腰上挂着一小袋粮，手里一杆比人还高的长枪，枪头下面系着两条灯火色的布",
  huona: "一头短红发，旧军大衣洗得发白，扣子是木头的，一颗不少，一边肩上扣着铁甲，手里一把军刀，背上插着旧船帆缝的旗：旗上红几道，就是刻了几道"
};
export const SKIN_INFO = {
  forestChild: { name: "森林之子", tag: "藤希专属", desc: () => "白花别在发间，枝叶随风舒展。乘风时，脚下的花环随云升起。" },
  sourceKing: { name: "源王", tag: "岩心专属", desc: () => "浮石环绕金冠，熔金沿着岩甲流动。发动恒定时，岩石合拢成晶壳。" },
  king: { name: "王", tag: "西蒙专属", desc: () => "金冠、太阳纹王袍与黄金长弓。蓄力时王徽亮起，松手射出重箭。" },
  winter: { name: "糖霜", tag: "冬日", desc: () => "毛线帽、毛领短袄，背着百衲布缝的大礼物袋：挨打时袋子把喜灵装走，留下个礼物盒；闪避跳上小雪橇。拐杖是红白条的糖，丢出去的是会笑的铃铛，打中开一朵冰花。站久了，喜灵会舔拐杖糖、拆惊喜盒、打个大喷嚏、堆个小雪人。走路有两套：转着拐杖一蹦一蹦，或者滚雪球，推快了就站到雪球上。跳起来是吹泡泡糖飘上去，第二跳啪地破掉，再吹一个更大的。重击留杖以后变成姜饼人；大招是一整朵雪花，喜灵落地变成雪人，笑得直抖，笑停的人扣一顶小帽子。残血时袋子破个洞，帽檐挂着冰溜子，冻得哆嗦，补回血就贴一块糖霜星星；首领来了，喜灵钻进礼物袋，只露一双眼睛；一夜打光了，长出一棵圣诞树，糖撒得满地都是。" },
  hare: { name: "雪兔", tag: "三色可换", tints: [["white", "雪白", "#f4f7ff"], ["blue", "冰蓝", "#9cc3ee"], ["orange", "蜜橙", "#f3a65c"]], zoom: 0.9, /* 预览图拉远一点，耳朵才放得下 */ desc: () => "一整件兔耳绒大衣，两把短刀是胡萝卜。出刀扬雪，打中盖一个兔爪印，敌人头上点的是兔子灯。钻进雪里只露两只耳朵；大招把灯放上天，炸出一只兔子样的烟花。" },
  aurora: { name: "极光", tag: "冬日", desc: () => "大号羽绒服，护目镜推在乱头发上，围巾是一截极光，剑是一整块透光的冰。挥剑挂出一片光，打中像冰面裂开。跑起来脚下结冰，二段跳踩一块浮冰。破魔是满天极光；在空中放，极光往四面八方射出去。" },
  deer: { name: "鹿铃", nick: "驯鹿", tag: "冬日", zoom: 0.8, side: 34, /* 预览图拉远一点、往旁边挪一点，鹿才放得下 */ desc: () => "麂皮短大衣，两条麻花辫，发箍上一对小鹿角，手里牵着一头红鼻子驯鹿。平时它跟在身后，红鼻子照着路；风势满了，它跑到前面拉着藤希滑雪。站久了，藤希会喂它胡萝卜、跺着脚搓手、团个雪球让它顶在鼻子上、抱着它蹭蹭脸。走路有两套：踩着厚雪一脚高一脚低，或者坐上雪橇吹骨笛，推快了就抓紧缰绳飞跑。跳起来，鹿拉着雪橇飞上天，第二跳踩碎一颗大星星，再蹿高一截。鞭子换成一串松枝铃铛。重击追云时，藤希裹上熊皮变成小白熊，鹿的角结成冰，低头顶着人跑；大招乘风时变成鹿神，鹿也成了白鹿，一群光鹿从身后跑过。残血时断了一只小鹿角，鹿头上缠着绷带，补回血就扎上红布条、缝上格子布；首领来了，藤希套上一棵小松树装树，鹿把头扎进雪堆；一夜打光了，两个靠在一起吹笛子，天上飘起极光。" },
  lamb: { name: "暖绒", nick: "小绵羊", tag: "羊年", zoom: 0.88, side: 12, desc: () => "羊毛卷大衣，羊毛帽子上一对小弯角，脖子挂着小铃铛，披一条织着小羊的毯子。针换成大毛衣针，拖一根红毛线，扎中的地方炸开一团羊毛。闪避团成羊毛球滚过去，二段跳踩着小绵羊弹起来。补丁是一块块织出来的；大招一群小绵羊蹦出来，织好一条大毯子裹上身。" },
  harvest: { name: "丰年", nick: "麦子", tag: "岩谷专属", zoom: 0.86, desc: () => "放下刀以后的岩谷：麦穗编的王冠，稻草蓑衣当王袍，那把戏刃打弯了，成了割麦子的镰刀。怒气越多蓑衣越黄，满了草尖烧起来。戏刃先弹一道墨线，刀照着线走；止戈是落日底下一整片麦子，一刀割倒。闪避留个稻草人，惊起几只麻雀。站久了，岩谷会磨磨镰刀，拿拇指试试刀口；搓一把麦穗，吹掉壳，倒进嘴里嚼；几只系红布条的胖麻雀老来偷吃麦冠，赶走了过会儿又回来；再站下去就靠着一捆麦子坐下，把麦冠往下一拉，盖住眼睛打盹。走路时镰刀扛在肩上，一把一把撒种子，走过的地方冒麦苗；跑起来蓑衣往下掉麦粒，麻雀追在后面抢。" },
  firework: { name: "烟花", nick: "跨年", tag: "元旦", zoom: 0.86, desc: () => "跨年夜的未结：夜空色长衣绣着一朵朵烟花，大红围巾，背上插着三支烟花，细剑换成一根噼里啪啦的仙女棒。普攻一刀三响，红、金、蓝各炸一朵。第二条命就是跨年：存下时身后亮起一面钟，停在差一分零点；倒下那一刻零点到了，他在满天烟花里站起来。强化时脚边喷泉、身后接连放花。闪避骑着一支烟花窜出去。" },
  wick: { name: "灯芯", tag: "灯火", zoom: 0.9, desc: () => "守夜的未结：炭色夜行衣，下摆像烧着的纸边，银白头发的发梢烧焦了一截，腰上挂一盏纸灯。细剑是一根灯芯，尖上一直有一小朵火，普攻一刀三道火舌，打中烫出一个没合上的圈。血越少烧得越短：剑尖的火越来越小，衣摆一截一截往上烧。存下第二条命，五盏灯从身后升起来，留一盏停在头顶；被打死那一下灯灭了，四周一暗，火又着起来，背后亮起一盏大灯。强化时几盏灯绕着转。闪避一路留下小灯，二段跳踩着一盏灯。" },
  bloom: { name: "花开", tag: "野花", zoom: 0.88, desc: () => "一副在长夜里站了太久的盔甲，铁上生了青苔，缝里长出藤和野花。血越少，身上的花开得越多。重剑划过是一道花瓣，打中盖一朵花；重击三下三种花，三下全中，花串成一圈护在身边，盾剩多少花剩几朵。静默之誓时身后开一朵大花，花瓣一片片落完，誓言就到时候了；劈下去的地方，地里长出一排花。站着不动，脚边会慢慢长出花草。" },
  thief: { name: "怪盗", tag: "夜行", zoom: 0.84, desc: () => "夜里出来偷东西的尘洛，胆子还是那么小：礼帽大了一号，压不住一头乱发，紫黑披风翻过来是梅红的里子，短杖换成手杖，普攻甩出一张张解析卡。看透时原地只剩一顶帽子，被打飞的是帽子；帽子飞回头上，就是又能躲了。拆解伸出一只白手套，偷来的宝石绕着尘洛转。复刻先丢一张预告信，再从大礼帽里变出对手的大招。快没血时帽檐压低、披风裹紧，边冒汗边跑。" },
  koi: { name: "锦鲤", tag: "荷塘", zoom: 0.88, desc: () => "夜里也开着荷花的潮琳：象牙白的长发高高扎起，头顶一块红，像丹顶锦鲤；尖耳朵镶着一圈鱼鳍，眼角一点红，腮边落了两片小鳞。白裙洒着红斑，身后两条长长的尾鳍，短杖换成一枝荷花。普攻甩出一片鳍，水弹是裹着水的小锦鲤。水潭变成荷花池：亮边就是踩得进去的地方，花开着能走，收成花苞是在冷却。在池子之间走，是化成一条大锦鲤游过去。开渠时一群锦鲤跟着浪冲出去，大招攒了几格，身边就游着几条。发间那朵荷花开着，归潮就还在。站久了，潮琳会用手指在空中画一圈水珠，理理发间的荷花，屏住气看蜻蜓停在花枝上，再变出一片大荷叶坐下，脚尖点水；走路时脚边开一朵小荷花，走过就谢；跑起来贴着水面滑，尾鳍一左一右摆。" },
  star: { name: "追星", tag: "星夜", zoom: 0.88, desc: () => "把夜空穿在身上的西蒙：一头乱发染成夜空，越到发梢越亮，眼睛里有一点星芒，颧骨上落着两颗小星；月白短衣，披风是一整片夜空，箭筒里插的是星星，弓是一弯月牙。箭是流星，三箭连成一个小星座，第三箭最亮。跳步、二段跳都踩着星星，连着跳就踩出一串。大招好了，脚边蹲着一头星星连成的小狼；蓄力时大狼在身后一颗星一颗星亮起来，松手就追着人跑。记仇的时候，身上的星全变红，背后几颗红星就是还剩几秒。站久了，西蒙会抬手数天上的星星，数错了挠挠头；拨几下弓弦，掉几点星光；接住一颗掉下来的小星星，看一会儿再抛回去；再站下去就坐下，箭筒搁在腿边，抬头看流星。走路一步踩亮一颗星，走过就灭；跑起来披风拖出一小段星河。" },
  feitie: { name: "飞帖", tag: "驿路", zoom: 0.9, desc: () => "闲材一辈子都在替别人记事。这一回她自己做主，把密信缝进衣襟，夜里送出去。还是她那张脸、高马尾和橙色发带；紫短袍换成黛青驿差短褂，信纸色交领，腰上一叠封了火漆的信；两把短刀换成拆信的薄刃。站久了，她会按一按火漆、侧耳听巷口、把信折好，再抬头看一眼。走路有两套：贴着墙根小步走、走几步回头看，或者把信纸铺开当滑板，跑起来信拽着人。跳起来一封信折成纸鹤，把她托上天，第二跳纸鹤再扇一下。遁地时斗篷合上，换成信使；焚卷以后信纸烧起来，换成烧帖。残血时信散了、褂子撕了口，补回血就重新封上。首领来了，她把信藏进袖子蹲下去；一夜打光了，放出一群纸鹤。" },
  kite: { name: "纸鸢", tag: "风筝", zoom: 0.84, side: 10, desc: () => "守城的人在城头放起一只燕子风筝，让远处的人知道城还在。还是贝克那张脸，那条橙围巾；长枪换成了一根长竹竿，竿头系着线，线那头牵着一只燕子。横着一圈，三条彩色纸带跟着甩开；竖着一圈，燕子在竿头翻个跟头；第三下风筝吃满了风，拽着人往前冲。竿头正好打中，飞出去一只金燕子。开大招，身后立起一截纸扎的城头，风筝一只一只升上天，线放长了，竹竿也打得更远；天上还剩几只就是还有几秒，一秒断一根线。大招好了，燕子肚子上的小灯会亮。平时燕子自己飘在身后：站久了，贝克会收线放线，等一只真燕子落到线轴上歇脚，拿浆糊补风筝，再站下去就坐下来看它飞。走路时燕子慢慢跟着，跑起来越飞越高。" },
  box: { name: "纸箱骑士", tag: "手工", zoom: 0.86, desc: () => "乐尼跟塞连斯学剑，也想要一身那样的盔甲，就拿纸箱、胶带和蜡笔给自己糊了一套。还是乐尼那张脸、那头乱发，脸上蹭着蜡笔印，贴着一块创可贴。头盔是倒扣的小纸箱，插着红皱纹纸的缨子；披风是床单，护肩是锅盖，大剑是硬纸板贴了银纸。招式全是拿蜡笔画出来的：新月斩是一弯歪歪扭扭的月亮，普通的在笑，有控制的瞪着眼、外面多描一弯。闪避留下一串蜡笔小人，二段跳踩一根弹簧；停在空中踩着蜡笔云，身边的太阳光一道一道被擦掉，擦完就放。破魔在对手脸上打一个大红叉。剑上画着月亮，是存了一记破魔斩；画着红叉，是大招好了。站着的时候，胸口的箱盖弹开了，自己拿胶带粘；给剑上画颗星星；举起剑摆架势，剑尖却软了下来。站久了就学塞连斯拄着剑站岗，站着站着睡着了。跑起来头盔会滑下来挡住眼睛。" },
  lava: { name: "熔岩", tag: "火山", zoom: 0.88, desc: () => "把一座火山穿在身上的岩心：头发、胡子是冷掉的黑石，梢上烧着红，眼里一点火光；肩甲还是那块回纹，纹路里淌着岩浆，石剑也是火山里凿出来的。越打越烫：不动如岩涨到哪，身上的裂缝就从脚往上亮到哪，满了整个人发红。强化时石剑烧成熔岩，亮的那一段就是还剩多久，砍下去地上炸开一道岩浆；砍完剑冷成黑的、冒着白汽，汽停了才能再动。恒定时岩浆冷成一层石壳，裂缝从地面往上亮，亮到顶就碎开，碎石绕着人转，那就是护盾。站久了，岩心会伸个懒腰打哈欠，冒一口热气；把石剑往地上一插，拍掉肩上的石渣；挠挠胡子，掉两颗火星；再站下去就跺开一条小地缝，盘腿坐下烤红薯。走路时石剑扛在肩上，一步一个暗红的脚印；跑起来剑拖在身后，划出一溜火星。" },
  shadow: { name: "皮影戏", tag: "灯影", zoom: 0.8, desc: () => "把那段历史演成一台戏的梅墨：书烧得掉，戏烧不掉。蓝布长衫换成一身红绿黑的彩色皮影，镂着梅花，关节有铆钉，背后连着竹签子；头发边上透着灯光，眼尾一笔红。大笔换成挑皮影的竹竿，三笔甩出三个影子：小兵、战马、大将，大将最重。记下一页，身边就多一个小皮影人，凯里、洛因、喜灵、霍纳、费尔，凑齐就是当年的起义队伍。走路有两套：一格一格地走皮影步，或者骑上皮影马，推快了就撒开蹄子跑。跳起来，幕后伸出一双大手，拿竹签把人挑上天，第二跳在半空里亮个相。重击落笔时换成大将，金盔翎子，背后四面靠旗；小皮影人一起扑出去，再回来贴在背后，灯一盏盏灭，就是增伤还剩多久。大招重写时换成军师，纶巾、长髯、羽扇；身后拉开一块亮幕，刚才挨的打倒着演一遍，幕布卷过来裹住人，变成护盾。残血时皮子裂开，漏出灯光，补回血就拿金线缝上；首领来了，躲到一块布景石头后面；一夜打光了，大伙出来鞠躬谢幕。" },
  voyage: { name: "远航", tag: "出海", zoom: 0.88, desc: () => "被赶到最远的海边以后，霍纳没认输，自己造了一条船出海。旧军大衣改成船长服，深蓝底、白翻领，木头扣子一颗不少；肩上扣着一截船头木，老师给的刻木挂在胸口当护身符。背上的旗变成船帆，刻一道就升一格，五道满帆，挨打掉一道就落一格。军刀带出浪：斜劈一个浪头，平抹一排浪，直刺冲出一个船头，最重。插旗是把桅杆插进地里，脚下铺开一圈甲板，那一圈就是他的地盘，护盾是裹在身边的船舷。大招时一条大船从身后破浪开出来，把身边的人冲开；然后灯塔的光跟着他，脚边六盏灯一盏盏灭，全灭就是时间到。" },
  peddler: { name: "货郎", tag: "货担", zoom: 0.84, desc: () => "洛因的爹是跑买卖的。被赶走以后，洛因挑起爹的货担走街串巷，一边卖小玩意儿，一边攒钱办学堂。歪扣一顶破草帽，鼻梁上架一副小圆眼镜，靛蓝短褂缝着补丁，戒尺换成秤杆；扁担一颤一颤，两头的货箱叮当响，后头蹲着一只八哥，替洛因吆喝，也替洛因记账。站久了，洛因会摇摇拨浪鼓、掰着手指算账、擦擦眼镜，再坐到货箱上教八哥认字，八哥老念错，脑袋上就挨一下。走路有两套：挑着担子走，或者推一辆独轮车，推快了就踩上去滑。跳起来抓着一支大竹蜻蜓，转着圈飞上天。普攻弹出去的是竹蜻蜓、铃铛和陀螺，陀螺最重，货箱上亮着几个小抽屉就是还剩几成货。谁捡了洛因的货，头上就挂一张赊账条；重击收账时洛因变成账房先生，瓜皮帽、长衫、大算盘，八哥喊一嗓子，连条子带人一起扯过来。大招时换上方巾当教书先生，两只货箱撑开，变成一间街边小学堂，谁在里面动手，八哥就叼着粉笔头砸谁。残血时草帽破了洞，货箱捆上麻绳，补回血就缝块红布、钉块木板；首领来了，八哥一头扎进草帽里。" },
  yuanxiao: { name: "元宵", tag: "花灯", zoom: 0.86, desc: () => "怕了一辈子的费尔，正月十五提着灯出门给自己壮胆。暗红棉袍镶着毛边，金线绣一圈小灯笼，腰上的钥匙圈换成一串灯谜；拐杖变成挑灯的长竿，手里那盏竹骨纸糊的羊花灯是他的伴：他怕，羊耳朵就耷拉下来直哆嗦；他跑，羊就被拽得四脚离地；街上太平，羊就跳到地上让他牵着遛，跑起来反倒是羊拽着他；他跳，羊就鼓成一盏孔明灯，把他整个人拽上天。残血时灯纸破了口，漏着风忽明忽暗，补回血就贴上一块红纸。怕满了就是「那几夜」，羊角烧得通红，竿子一扫甩出一圈火龙。重击会换一副脸：投靠时戴上陪笑的娃娃面具，羊灯一照，对手的影子变成一盏人形大花灯；翻脸时面具一翻成了黑凶脸，红袍翻成黑袍，一竿捅穿灯纸。大招时当上灯官：戴乌纱帽，羊灯变大驮着他，身后亮起一座灯山，倒戈的时间过去多少，灯就灭几排，全灭就是翻脸的时候。" },
  parade: { name: "拜年队", nick: "领队", tag: "元旦", zoom: 0.8, desc: () => "过年的精灵王领着队伍去拜年：大红王袍滚金边，绒球冠上两根长翎子，弯刀拖一条红绸。叫来的分灵各有差事，一个打灯笼，一个敲锣，一个舞狮。打中贴一张斗方：福、春、吉、喜。号令是一声大鼓，队伍立刻到齐。称王时一条金龙绕着凯里转，两边垂下春联。闪避铺开一卷红毯，二段跳踩一面小鼓。" },
  ram: { name: "守岁", nick: "大公羊", tag: "羊年", zoom: 0.84, side: 6, desc: () => "除夕夜还守着门的高尔德：一对卷起来的大羊角，铜打的羊脸遮着半张脸，肩上一大领长羊毛。盾是一扇朱红大门，硬化几层就亮几排门钉；举盾存下的伤害，让羊角从根往尖亮起来。短矛挂一盏红灯笼。大招从地里立起一座城门，六秒到了门一开，一头大公羊冲出去撞人。闪避从这扇门进、那扇门出。" },
  tideIllustrated: { name: "引潮者", tag: "平涂手绘", desc: () => "沿用概念图的低马尾、浪边披风和玉头短杖。" },
  illustrated: { name: "手绘版", tag: "专属造型", desc: (c) => `${c.name}的平涂手绘皮肤，${ILLUSTRATED_LOOKS[c.id]}。` },
  optimized: { name: "优化版", tag: "专属造型", desc: (c) => `${c.name}的专属优化版：${OPTIMIZED_LOOKS[c.id]}。衣服、头饰随身体动作，保留现有出招节奏。` },
  anim: { name: "逐帧动画", tag: "站长专用", desc: (c) => c.id === "selians" ? `一帧一帧画好的塞连斯（站长用 GPT 画的序列图）：站姿、跑、跳、二段跳空翻、落地、闪避、三连斩、回旋重击、空中攻击、下砸、下砸落地、大招、受伤、被击飞、眩晕、倒地、后退、蓄力都是手绘帧。` : `一帧一帧画好的${c.name}（站长用 GPT 画的序列图）：站姿、跑、后退、跳、空翻、闪避、三连斩、跳劈、冲刺斩、空中攻击、空中蓄力和剑气、下砸、破魔斩、大招破魔、受伤、被击飞、眩晕、倒地都是手绘帧；还没画的动作暂时用代码画的小人。` },
  pixel: { name: "像素", tag: "复古", desc: (c) => `一格一格的复古像素小人。${c.name}${LOOK_TEXT[c.id] || ""}。跑、空翻、每一招都有自己的动作。` },
  smooth: { name: "平滑", tag: "矢量", desc: (c) => `线条干净的矢量小人。${c.name}${LOOK_TEXT[c.id] || ""}。衣摆、头发、披风会跟着动作飘。` },
  classic: { name: "经典", tag: "默认", desc: (c) => `${c.name}的默认造型，照人设画的简笔小人。` }
};

/* 品质（2027-01-01，站长：「把皮肤排一下品质……这样子不需要全做」「典藏改成藏品」「往上面再加一个，叫限定，包含这些所有细节」）。
   精良 = 整套衣服、特效、声音；稀有 = 做得更好：一眼认得出、想法贴人、大招有场面；藏品 = 再加小动作（站、走、跑）；限定 = 全都有，再加只有限定才做的：残血变样、单独的跳跃动作、两套走路动作、打光动作、首领反应、大招按键、两个形态（重击一个、大招一个）。
   别的品质不补这些（2027-01-02，站长：「毕竟是限定，典藏那个就不做了」），「花开」「怪盗」「灯芯」已经有的残血变样留着。
   转身、灯光这种写一份大家共用的不算在品质里。品质只看做得怎么样；价钱跟着品质走（下面的 TIER_PRICE）。做新皮肤先定品质，再照着做；没写的（收起来的、站长专用的）不显示。详见 开发说明.md「皮肤品质」 */
export const TIERS = { limited: { name: "限定", col: "#ff8d7a" }, prized: { name: "藏品", col: "#f3d27a" }, rare: { name: "稀有", col: "#8fb8f2" }, fine: { name: "精良", col: "#8fd6a8" }, plain: { name: "普通", col: "#b9b3d0" } };
const SKIN_TIER = {
  yuanxiao: "limited", peddler: "limited", shadow: "limited", winter: "limited", deer: "limited", feitie: "limited",
  koi: "prized", star: "prized", lava: "prized", kite: "prized", harvest: "prized", box: "prized",
  bloom: "rare", thief: "rare", voyage: "rare", parade: "rare", ram: "rare", lamb: "rare", aurora: "rare", firework: "rare", wick: "rare",
  hare: "fine",
  pixel: "plain", smooth: "plain", classic: "plain"
};
export const tierOf = (k) => TIERS[SKIN_TIER[k]] || null;
/* 皮肤价格：跟着品质走（2027-01-02，站长：「限定50个曙光 藏品20个 稀有5个 精良就是一个曙光或者50,000源晶 普通就10,000 以后都是这样」）。新皮肤在 SKIN_TIER 里定了品质，价钱自己就有，别再单独写。
   数字 = 源晶；{ dawn: 几个 } = 只收曙光；{ dawn: 几个, gem: 多少 } = 两样都收，玩家挑一样付；{ quest: 哪个长期任务 } = 不卖，做完任务领（quests.js）。
   ODD 是不照品质来的：经典是每个人一开始就有的；「极光」不卖；收起来的那几款没有品质，还是老价钱。哪一款想单独定价，站长在网页上改（#tune「皮肤价格」）。
   永久解锁（记在账号存档 player.skins，格式 "角色id:皮肤"）。游客只能用经典；登录的玩家一开始也只有经典；站长全部能用。逐帧动画仍然只给站长，不卖。 */
export const TIER_PRICE = { limited: { dawn: 50 }, prized: { dawn: 20 }, rare: { dawn: 5 }, fine: { dawn: 1, gem: 50000 }, plain: 10000 };
const ODD = { classic: 0, aurora: { quest: "aurora" }, forestChild: { dawn: 50 }, sourceKing: { dawn: 50 }, king: { dawn: 50 }, tideIllustrated: 60000, illustrated: 60000, optimized: 40000 };
export const SKIN_PRICE = { ...Object.fromEntries(Object.entries(SKIN_TIER).map(([k, t]) => [k, typeof TIER_PRICE[t] === "object" ? { ...TIER_PRICE[t] } : TIER_PRICE[t]])), ...ODD };
export const isLimited = (c) => SKIN_TIER[skinOf(c)] === "limited"; /* 身上穿的是「限定」：跳跃有自己的一整套，脚下不冒灰；皮肤预览多演几样 */
/* 品质的小牌子，皮肤页和商店都用；没定品质的返回 null */
export const tierChip = (h, k) => { const t = tierOf(k); return t && h("i", { class: "tier", style: `--t:${t.col}`, text: t.name }); };
/* 系列皮肤（2027-01-01，站长：「搞个系列皮肤，在商店里点一下那个系列皮肤，就能找到那些这个系列的所有皮肤」）：商店顶上一排，点一个只看这个系列。
   只管怎么归类，不影响品质和价钱。一款主题皮肤只放一个系列；新皮肤把代号加进 skins 里就行，先后就是页面上的先后（前两款画在入口上）。
   id 是网址（#shop-winter），定了别改；name、say 随便改，改了 lang-en.js 左边也要跟着改。像素、平滑、经典和收起来的那几款不进系列。 */
export const SERIES = [
  { id: "winter", name: "冬日", col: "#9cc3ee", say: "下雪天出门的一身：毛线帽、兔耳朵、雪橇、极光。", skins: ["winter", "hare", "aurora", "deer"] },
  { id: "newyear", name: "新春", col: "#ff8d7a", say: "从跨年夜到正月十五：放烟花、守岁、拜年、提灯。", skins: ["firework", "ram", "parade", "lamb", "yuanxiao"] },
  { id: "night", name: "长夜灯火", col: "#f3d27a", say: "天黑了才好看：一盏灯、一片星、一台皮影，还有个夜里偷东西的。", skins: ["wick", "star", "shadow", "thief"] },
  { id: "folk", name: "人间烟火", col: "#e6a878", say: "放下兵器去过日子：挑担卖货、上城头放风筝、造船出海、下地割麦、拿纸箱糊盔甲。", skins: ["peddler", "kite", "voyage", "harvest", "box"] },
  { id: "wild", name: "山野", col: "#8fd6a8", say: "山里水里长出来的：野花、荷塘、火山。", skins: ["bloom", "koi", "lava"] },
  { id: "post", name: "驿路", col: "#7aa8a4", say: "路上来往的：驿站、密信、夜路，还有送信的人。", skins: ["feitie"] }
];
let canUseFrameSkin = false, signedIn = false, ownedSkins = new Set(), api = null, saveT = null, pendingSel = {}, ownedHeroes = new Set();
export function updateSkinAccess(user, a) {
  if (a) api = a;
  canUseFrameSkin = user?.isAdmin === true;
  signedIn = !!user;
  if (!user) { ownedSkins = new Set(); ownedHeroes = new Set(); return; }
  if (api) api.getPlayer().then((p) => { if (api.user && api.user.uid === user.uid) loadSkinSave(p); }).catch(() => {});
}
/* 读账号存档：已解锁的皮肤；每个角色上次用的皮肤（换设备 / 退出再登录也还是这个） */
export function loadSkinSave(p) {
  ownedSkins = new Set(Array.isArray(p && p.skins) ? p.skins : []);
  ownedHeroes = new Set(Array.isArray(p && p.owned) ? p.owned : []);
  const sel = (p && p.skinSel) || {};
  for (const id in sel) { try { localStorage.setItem("msj_skin_" + id, sel[id]); } catch (_) {} }
}

/* 收起来的皮肤：开关在 switches.js 的 FRAME_SKINS_OPEN。站长照样能看、能穿；玩家看不到、买不了、穿不上，买过的还在存档里 */
const SHELF = new Set(["illustrated", "tideIllustrated", "optimized", "king", "sourceKing", "forestChild"]);
export const shelved = (k) => !FRAME_SKINS_OPEN && SHELF.has(k);
/* 玩家买过、现在收起来的那几款（皮肤页上说一声，免得以为丢了） */
export const keptSkins = (c) => (canUseFrameSkin ? [] : allSkinsFor(c, true).filter((k) => shelved(k) && skinOwned(c, k)));
/* 小标签：站长看到收起来的那几款，写明玩家看不到 */
export const skinTag = (k) => (shelved(k) ? "收起来了" : SKIN_INFO[k].tag);

/* 这个角色有哪些皮肤（不管解没解锁）。all = 联机对面 / 预览用：逐帧动画、收起来的也算 */
export function allSkinsFor(c, all) {
  const seen = (k) => SKIN_INFO[k] && (all || canUseFrameSkin || !shelved(k));
  if (c?.tide) return ["tideIllustrated", "koi", /* 「锦鲤」：样子在 koi-chaolin.js，特效在 koi-chaolin-fx.js */ "optimized", "pixel", "smooth", "classic"].filter(seen);
  const choices = [];
  if (c?.id === "tengxi") choices.push("forestChild", "deer"); /* deer：冬天的皮肤「鹿铃」，样子在 winter-deer.js，鹿在 winter-reindeer.js，特效在 winter-deer-fx.js */
  if (c?.id === "pulis") choices.push("lamb"); /* 羊年第一款「暖绒」，样子在 winter-lamb.js，小羊、毛线在 winter-flock.js，特效在 winter-lamb-fx.js */
  if (c?.id === "yanxin") choices.push("sourceKing", "lava"); /* lava：「熔岩」，样子在 lava-yanxin.js，特效在 lava-yanxin-fx.js，小动作在 lava-yanxin-moves.js */
  if (c?.id === "feier") choices.push("yuanxiao"); /* 「元宵」：样子在 yuanxiao-feier.js，羊花灯、灯山在 yuanxiao-lamps.js，小动作和特效在 yuanxiao-feier-fx.js */
  if (c?.id === "luoyin") choices.push("peddler"); /* 「货郎」：样子在 peddler-luoyin.js，货箱、货、八哥、学堂在 peddler-wares.js，小动作和特效在 peddler-luoyin-fx.js */
  if (c?.id === "beike") choices.push("kite"); /* 「纸鸢」：样子在 kite-beike.js，风筝和特效在 kite-beike-fx.js，小动作在 kite-beike-moves.js */
  if (c?.id === "huona") choices.push("voyage"); /* 「远航」：样子在 voyage-huona.js，船帆、大船在 voyage-ship.js，特效在 voyage-huona-fx.js */
  if (c?.id === "meimo") choices.push("shadow"); /* 「皮影戏」：样子在 shadow-meimo.js，皮影人在 shadow-puppets.js，特效在 shadow-meimo-fx.js */
  if (c?.id === "ximeng") choices.push("king", "star"); /* star：「追星」，样子在 star-ximeng.js，特效在 star-ximeng-fx.js */
  if (c?.id === "xiling") choices.push("winter"); /* 冬天的皮肤，样子在 winter-looks.js */
  if (c?.id === "xiancai") choices.push("hare", "feitie"); /* 雪兔在 winter-hare.js；飞帖在 feitie-looks.js、feitie-fx.js */
  if (c?.id === "lenie") choices.push("aurora", "box"); /* aurora：「极光」，样子在 winter-aurora.js，特效在 winter-aurora-fx.js；box：「纸箱骑士」，样子在 box-lenie.js，特效在 box-lenie-fx.js，小动作在 box-lenie-moves.js */
  if (c?.id === "gaoerde") choices.push("ram"); /* 羊年第二款「守岁」：样子在 newyear-gaoerde.js，特效在 newyear-gaoerde-fx.js */
  if (c?.id === "weijie") choices.push("firework", "wick"); /* 元旦的「烟花」：样子在 newyear-weijie.js，特效在 newyear-weijie-fx.js；wick：「灯芯」，样子在 lantern-looks.js，特效在 lantern-fx.js */
  if (c?.id === "selians") choices.push("bloom"); /* 「花开」：样子在 bloom-selians.js，特效在 bloom-selians-fx.js */
  if (c?.id === "chenluo") choices.push("thief"); /* 「怪盗」：样子在 thief-chenluo.js，特效在 thief-chenluo-fx.js */
  if (c?.id === "kairi") choices.push("parade"); /* 元旦的「拜年队」：样子在 newyear-kairi.js，分灵和特效在 newyear-kairi-fx.js */
  if (c?.id === "yangu") choices.push("harvest"); /* 「丰年」：样子在 harvest-yangu.js，特效在 harvest-yangu-fx.js，小动作在 harvest-yangu-moves.js */
  if (c && (canUseFrameSkin || all) && ANIM[c.id]) choices.push("anim");
  if (c && ART[c.id + "3d"]) choices.push("art3d");
  if (c && ART[c.id]) choices.push("art");
  if (c && ILLUSTRATED_LOOKS[c.id]) choices.push("illustrated");
  if (c && OPTIMIZED_LOOKS[c.id]) choices.push("optimized");
  return choices.concat("pixel", "smooth", "classic").filter(seen);
}
/* 一个系列里都有谁的哪款：[[角色, 皮肤], …] */
export const seriesSkins = (s) => s.skins.flatMap((k) => CHARACTERS.filter((c) => !c.hidden && allSkinsFor(c).includes(k)).map((c) => [c, k]));
/* 站长能在网页上改（tune.js）：皮肤的价格、名字、小标签，还有每个角色每款皮肤自己的介绍 */
tune("price.skin", SKIN_PRICE);
for (const k in SKIN_INFO) tune("skin." + k, SKIN_INFO[k], { skip: ["nick", "tints", "zoom", "side"] });
/* 这个文件跟别的几个互相 import，刚加载时 ILLUSTRATED_LOOKS 这些可能还没好，所以介绍的默认字等编辑页打开时（skinTexts）才算 */
const SAY = {};
for (const k in SKIN_INFO) { SAY[k] = SKIN_INFO[k].desc; SKIN_INFO[k].desc = (c) => said(`skinText.${c.id}:${k}`) ?? SAY[k](c); }
let textsOn = false;
export function skinTexts() {
  if (textsOn) return; textsOn = true; const T = {};
  for (const c of CHARACTERS) for (const k of allSkinsFor(c, true)) T[c.id + ":" + k] = SAY[k](c);
  tune("skinText", T);
}
export function skinOwned(c, k) {
  if (canUseFrameSkin || k === "classic") return true; /* 站长：全部皮肤，以后新加的也有 */
  if (!signedIn || !c) return false;
  return ownedSkins.has(c.id + ":" + k);
}
/* 现在能用的皮肤（已解锁的） */
export function skinsFor(c) { return allSkinsFor(c).filter((k) => skinOwned(c, k)); }
export const skinCost = (k) => costOf(SKIN_PRICE[k] ?? 100000);
/* 哪一档多少钱，写成一句：限定 50 个曙光，藏品 20 个曙光……（编辑页、忧灵用） */
export const tierPrices = () => Object.keys(TIERS).map((t) => `${TIERS[t].name} ${costOf(TIER_PRICE[t]).say}`).join("，");
/* 收曙光的皮肤和角色，写成一句，便宜的在前，一样价钱的放一起：1 个：闲材的「雪兔」（5万源晶也行）；5 个：普利斯的「暖绒」、高尔德的「守岁」……；50 个：喜灵的「糖霜」……。曙光窗口、忧灵都从这里拿，以后加新的自动跟上 */
export function dawnShop() {
  const L = CHARACTERS.flatMap((c) => [...(c.dawn ? [["角色" + c.name, c.dawn]] : []), ...allSkinsFor(c).filter((k) => skinCost(k).key === "dawn").map((k) => [`${c.name}的「${SKIN_INFO[k].name}」` + (skinCost(k).ways ? `（${skinCost(k).ways[1].say}也行）` : ""), skinCost(k).n])]);
  return [...new Set(L.map((x) => x[1]))].sort((a, b) => a - b).map((n) => `${n} 个：${L.filter((x) => x[1] === n).map((x) => x[0]).join("、")}`).join("；");
}
/* 不卖、做任务拿的：乐尼的「极光」 */
export const questSkins = () => CHARACTERS.flatMap((c) => allSkinsFor(c).filter((k) => skinCost(k).key === "quest").map((k) => `${c.name.replace("最初的", "")}的「${SKIN_INFO[k].name}」`)).join("、");
export const isGuest = () => !signedIn;
export const gotSkin = (key) => { ownedSkins.add(key); }; /* 做任务领到的（"角色id:皮肤"）：存档已经写好了，这里只是马上认得 */
/* 一款皮肤有好几个颜色的（SKIN_INFO 里写 tints: [[代号, 名字, 小圆点的颜色], …]，第一个是默认）：买一次，全部颜色都能换。
   选了哪个跟皮肤记在一起：本机 msj_skin_角色id:皮肤，账号 player.skinSel["角色id:皮肤"] */
export const tintsOf = (k) => (SKIN_INFO[k] && SKIN_INFO[k].tints) || null;
export function tintOf(c, k = skinOf(c)) {
  const T = tintsOf(k); if (!c || !T) return null;
  let v = c._tint; if (!v) try { v = localStorage.getItem(`msj_skin_${c.id}:${k}`); } catch (_) {}
  return T.some((t) => t[0] === v) ? v : T[0][0];
}
/* 名字：雪兔 · 冰蓝 */
export const skinLabel = (c, k = skinOf(c)) => { const t = tintOf(c, k); return SKIN_INFO[k].name + (t ? " · " + tintsOf(k).find((x) => x[0] === t)[1] : ""); };
export function setTint(c, k, t) { if (c && skinOwned(c, k) && (tintsOf(k) || []).some((x) => x[0] === t)) remember(c.id + ":" + k, t); }

export function skinOf(c) {
  if (!c) return "classic";
  if (c._skin && allSkinsFor(c, true).includes(c._skin)) return c._skin; // 皮肤预览、联机对面的皮肤
  const choices = skinsFor(c);
  let v = null; try { v = localStorage.getItem("msj_skin_" + c.id); } catch (_) {}
  if (choices.includes(v)) return v;
  if (!canUseFrameSkin) return shelved(v) && skinOwned(c, v) ? choices[0] : "classic"; /* 没选过（或选的那款没解锁）：经典。穿着的那款收起来了：换成手里剩下的最好的一款 */
  if (c.tide && !shelved("tideIllustrated")) return "tideIllustrated";
  if (choices.includes("anim")) return "anim";
  if (choices.includes("art3d")) return "art3d";
  if (choices.includes("art")) return "art";
  return !animNew() ? "classic" : pixelOn() ? "pixel" : "smooth";
}

export function setSkin(c, k) {
  if (c && skinsFor(c).includes(k)) remember(c.id, k);
}
function remember(key, val) {
  try { localStorage.setItem("msj_skin_" + key, val); } catch (_) {}
  if (api && api.user) { /* 存进账号：退出再进、换设备都还是这款 */
    pendingSel[key] = val; clearTimeout(saveT);
    saveT = setTimeout(async () => {
      const add = pendingSel; pendingSel = {};
      try {
        await api.editPlayer((p) => ({ skinSel: { ...(p.skinSel || {}), ...add } }));
      } catch (_) {}
    }, 500);
  }
}
/* 英雄：不标价的（乐尼、未结、塞连斯）人人都有；其他用源晶或者曙光解锁（characters.js 的 price / dawn，记在存档 player.owned，闯关和竞技场共用）。
   站长自动拥有现在和以后的所有英雄、所有皮肤（不按清单，新加的也算）。 */
export function heroOwned(c) {
  if (!c) return false;
  if (canUseFrameSkin || !heroCost(c).n) return true;
  return signedIn && ownedHeroes.has(c.id);
}
/* 直接拿一份存档判断（存档刚读回来、还没 loadSkinSave 时用） */
export function noteHeroes(list) { if (signedIn && Array.isArray(list)) ownedHeroes = new Set(list); }
export const heroOwnedIn = (p, c, admin) => !!c && (admin || !heroCost(c).n || (Array.isArray(p && p.owned) && p.owned.includes(c.id)));
/* 从存档里扣钱：够就返回扣完的存档，不够返回 { why: 一句话 } */
function pay(p, cost) {
  const have = Number.isInteger(p[cost.key]) ? p[cost.key] : 0;
  return have < cost.n ? { why: `${cost.name}不够，还差 ${cost.n - have}${cost.key === "dawn" ? " 个" : ""}` } : { ...p, [cost.key]: have - cost.n };
}
/* 买角色、买皮肤、换皮肤都走 editPlayer（跟领任务奖励一样）：照最新的存档扣钱、加东西，在同一笔里。
   别的设备已经买过的不会再扣一次；同时在领源晶、同时买两样，也不会互相盖掉 */
export async function buyHero(c) {
  if (!api || !api.user) return "登录后才能解锁英雄";
  if (heroOwned(c)) return null;
  let why = null; const cost = heroCost(c);
  const np = await api.editPlayer((p) => {
    const owned = Array.isArray(p.owned) ? p.owned : ["lenie"]; why = null; if (owned.includes(c.id)) return null;
    const got = pay(p, cost); if (got.why) { why = got.why; return null; }
    return { [cost.key]: got[cost.key], owned: [...owned, c.id] };
  });
  if (why) return why;
  ownedHeroes = new Set(np.owned);
  return null;
}

/* 解锁一款皮肤（源晶或者曙光，看 SKIN_PRICE）。两样都收的，way 说用哪样付（"dawn" / "crystals"，不写 = 曙光）。返回 null = 成功，否则返回一句为什么不行 */
export async function buySkin(c, k, way) {
  if (!api || !api.user) return "登录后才能解锁皮肤";
  if (skinOwned(c, k)) return null;
  if (k === "anim" || !allSkinsFor(c).includes(k)) return "这款不能买";
  if (skinCost(k).key === "quest") return "这款不卖，做任务拿";
  let why = null; const all = skinCost(k), cost = all.ways ? all.ways.find((w) => w.key === way) || all.ways[0] : all, key = c.id + ":" + k;
  await api.editPlayer((p) => {
    const skins = Array.isArray(p.skins) ? p.skins : []; why = null; if (skins.includes(key)) return null;
    const got = pay(p, cost); if (got.why) { why = got.why; return null; }
    return { [cost.key]: got[cost.key], skins: [...skins, key] };
  });
  if (why) return why;
  ownedSkins.add(key);
  return null;
}

// 暂停菜单里：点一下换下一个皮肤
export function skinToggle(h, getChar) {
  const label = () => `皮肤：${skinLabel(getChar())}`; /* 有几个颜色的，一个颜色算一步 */
  const b = h("button", { class: "btn", onclick: () => { const c = getChar(); const L = skinsFor(c).flatMap((k) => (tintsOf(k) || [[null]]).map((t) => [k, t[0]])), k0 = skinOf(c), t0 = tintOf(c), i = L.findIndex(([k, t]) => k === k0 && t === t0), [k, t] = L[(i + 1) % L.length]; if (t) setTint(c, k, t); if (k !== k0) setSkin(c, k); b.textContent = label(); } }, label());
  return b;
}

// 站长专用：动作速度按钮（暂停菜单里点一下换一档：1× → ½ → ¼ → ⅒）
const SPEEDS = [[1, "1×"], [0.5, "½"], [0.25, "¼"], [0.1, "⅒"]];
export function speedToggle(h, get, set) {
  const b = h("button", { class: "btn" });
  const lab = () => { b.textContent = "动作速度 " + (SPEEDS.find(([k]) => k === get()) || SPEEDS[0])[1]; };
  b.onclick = () => { const i = SPEEDS.findIndex(([k]) => k === get()); set(SPEEDS[(i + 1) % SPEEDS.length][0]); lab(); };
  lab(); return b;
}

