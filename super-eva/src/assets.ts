import { Assets, type Texture } from "pixi.js";

import candyCaneUrl from "./assets/candy-cane.svg";
import baubleUrl from "./assets/bauble.svg";
import candyGingerbreadUrl from "./assets/candy-gingerbread.svg";
import candyGoldstarUrl from "./assets/candy-goldstar.svg";
import candyWrappedUrl from "./assets/candy-wrapped.svg";
import enemyCoalUrl from "./assets/enemy-coal.svg";
import enemyGlowUrl from "./assets/enemy-glow.svg";
import enemySnowballUrl from "./assets/enemy-snowball.svg";
import evaUrl from "./assets/eva.svg";
import grinchUrl from "./assets/grinch.svg";
import bombUrl from "./assets/enemy-bomb.svg";
import heartEmptyUrl from "./assets/heart-empty.svg";
import heartFullUrl from "./assets/heart-full.svg";
import powerHeartUrl from "./assets/power-heart.svg";
import powerShieldUrl from "./assets/power-shield.svg";
import titleSceneUrl from "./assets/title-scene.svg";

export interface GameTextures {
  background: Texture;
  eva: Texture;
  grinch: Texture;
  bomb: Texture;
  bauble: Texture;
  wrapped: Texture;
  candyCane: Texture;
  gingerbread: Texture;
  goldstar: Texture;
  coal: Texture;
  snowball: Texture;
  enemyGlow: Texture;
  powerHeart: Texture;
  powerShield: Texture;
  heartFull: Texture;
  heartEmpty: Texture;
}

const TEXTURE_URLS: Record<keyof GameTextures, string> = {
  background: titleSceneUrl,
  eva: evaUrl,
  grinch: grinchUrl,
  bomb: bombUrl,
  bauble: baubleUrl,
  wrapped: candyWrappedUrl,
  candyCane: candyCaneUrl,
  gingerbread: candyGingerbreadUrl,
  goldstar: candyGoldstarUrl,
  coal: enemyCoalUrl,
  snowball: enemySnowballUrl,
  enemyGlow: enemyGlowUrl,
  powerHeart: powerHeartUrl,
  powerShield: powerShieldUrl,
  heartFull: heartFullUrl,
  heartEmpty: heartEmptyUrl,
};

export async function loadGameTextures(): Promise<GameTextures> {
  const keys = Object.keys(TEXTURE_URLS) as (keyof GameTextures)[];
  const entries = await Promise.all(
    keys.map(
      async (key) =>
        [key, await Assets.load<Texture>(TEXTURE_URLS[key])] as const,
    ),
  );

  return Object.fromEntries(entries) as Record<keyof GameTextures, Texture>;
}
