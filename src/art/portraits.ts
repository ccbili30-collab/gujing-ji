import chenboUrl from "../assets/portraits/chenbo.webp";
import chengxiongUrl from "../assets/portraits/chengxiong.webp";
import mirrorUrl from "../assets/portraits/mirror.webp";
import wangduUrl from "../assets/portraits/wangdu.webp";
import yingwuDemonUrl from "../assets/portraits/yingwu_demon.webp";
import yingwuHumanUrl from "../assets/portraits/yingwu_human.webp";

export type PortraitId =
  | "wangdu"
  | "chengxiong"
  | "chenbo"
  | "yingwu_human"
  | "yingwu_demon"
  | "mirror";

const PORTRAIT_MAP: Record<PortraitId, string> = {
  wangdu: wangduUrl,
  chengxiong: chengxiongUrl,
  chenbo: chenboUrl,
  yingwu_human: yingwuHumanUrl,
  yingwu_demon: yingwuDemonUrl,
  mirror: mirrorUrl,
};

export function getPortraitUrl(id: PortraitId): string {
  return PORTRAIT_MAP[id];
}
