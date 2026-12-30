/* 三个重装在对决（竞技场、忍斗、2 对 2、三人组）里单独用的数（2026-12-31，站长：「是单机和对决的平衡」「改吧，就照这张表来」）。
   单机（不死长夜）、乱斗、争锋不看这里。重装的道理：扛得住，但是打得慢，不能又硬又疼。
     dmg   所有伤害乘多少（以前两个重剑都是 1.3）
     heavy 重击再乘多少
     hit   挨打以后 3 秒伤害乘多少（以前 1.15，1 = 没有这条）
     low   血越少伤害越高，两成血时再加几成（以前岩心 0.4）
     rec   血越少后摇越短，两成血时短几成（以前 0.5）
     flinch 1 = 普攻也守「连吃三下就护住」，不会把人一直打僵到死
     hp、atk 换掉角色表里的生命、攻击；guard 换掉高尔德举盾的数 */
import { tune } from "./tune.js?v=1798651078";
export const DUEL = {
  selians: { dmg: 1, heavy: 1, hit: 1, low: 0, rec: 0, flinch: 1 },
  yanxin: { dmg: 0.85, heavy: 1, hit: 1, low: 0, rec: 0.5, flinch: 0 },
  gaoerde: { hp: 200, atk: 16, guard: { storeMax: 80 } }
};
for (const id in DUEL) tune(`hero.${id}.duel`, DUEL[id]); /* 站长能在网页上改 */
const NONE = { dmg: 1, heavy: 1, hit: 1, low: 0, rec: 0, flinch: 0 };
export const duelOf = (char) => (char && DUEL[char.id]) || NONE;
/* 生命、攻击换成对决里的 */
export const duelStats = (char) => { const D = char && DUEL[char.id]; return D && D.hp ? { ...char.stats, hp: D.hp, atk: D.atk } : char.stats; };
