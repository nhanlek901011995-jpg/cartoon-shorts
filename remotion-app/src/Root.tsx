import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { CandyBomber, CANDY_FRAMES } from "./videos/candy/CandyBomber";
import { NoradSanta, NORAD_FRAMES } from "./videos/norad/NoradSanta";
import { KfcChristmas, KFC_FRAMES } from "./videos/kfc/KfcChristmas";
import { AlabamaPilot, ALABAMA_FRAMES } from "./videos/alabama/Alabama";
import { AlabamaBanned, ALABAMA_BANNED_FRAMES } from "./videos/alabama_banned/AlabamaBanned";
import { AlabamaWorkforce, ALABAMA_WORKFORCE_FRAMES } from "./videos/alabama_workforce/AlabamaWorkforce";
import { AlabamaWin, ALABAMA_WIN_FRAMES } from "./videos/alabama_win/AlabamaWin";
import { Apollo8, APOLLO8_FRAMES } from "./videos/apollo8/Apollo8";
import { TruceShort, TRUCE_FRAMES } from "./videos/truce/Truce";
import { HailMelon, HAIL_FRAMES } from "./videos/hailmelon/HailMelon";
import { SuperBowlShort, SUPERBOWL_FRAMES } from "./videos/superbowl/SuperBowlShort";
import { RoyalRumbleShort, ROYAL_RUMBLE_FRAMES } from "./videos/royal-rumble/RoyalRumbleShort";
import { AustinBeerTruckShort, AUSTIN_BEER_TRUCK_FRAMES } from "./videos/austin-beer-truck/AustinBeerTruckShort";
import { WarGamesShort, WARGAMES_FRAMES } from "./videos/wargames/WarGamesShort";
import { ThemistoclesShort, THEMISTOCLES_FRAMES } from "./videos/themistocles/ThemistoclesShort";
import { BastogneShort, BASTOGNE_FRAMES } from "./videos/bastogne/Bastogne";
import { Ussr1991Short, USSR_1991_FRAMES } from "./videos/ussr-1991/Ussr1991";
import { SantaSuitShort, SANTA_SUIT_FRAMES } from "./videos/santa-suit/SantaSuitShort";
import { FuryUsykShort, FURY_USYK_FRAMES } from "./videos/fury-usyk/FuryUsyk";
import { ChristmasBanShort, CHRISTMAS_BAN_FRAMES } from "./videos/christmas-ban/ChristmasBanShort";
import { SunglassesSpyShort, SUNGLASSES_SPY_FRAMES } from "./videos/sunglasses-spy/SunglassesSpyShort";
import { MasvidalKneeShort, MASVIDAL_KNEE_FRAMES } from "./videos/masvidal-knee/MasvidalKneeShort";
import { SnowplowGameShort, SNOWPLOW_GAME_FRAMES } from "./videos/snowplow-game/SnowplowGameShort";
import { NbaCupShort, NBA_CUP_FRAMES } from "./videos/nba-cup/NbaCupShort";
import { BenavidezScaleShort, BENAVIDEZ_SCALE_FRAMES } from "./videos/benavidez-scale/BenavidezScaleShort";
import { CastSheet } from "./videos/cast/CastSheet";
import { CharTest, CHAR_FRAMES } from "./videos/cast/CharTest";

export const Root: React.FC = () => (
  <>
    <Composition
      id="BridgeShort"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="CandyBomber"
      component={CandyBomber}
      durationInFrames={CANDY_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="NoradSanta"
      component={NoradSanta}
      durationInFrames={NORAD_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="KfcChristmas"
      component={KfcChristmas}
      durationInFrames={KFC_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="AlabamaPilot"
      component={AlabamaPilot}
      durationInFrames={ALABAMA_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="AlabamaBanned"
      component={AlabamaBanned}
      durationInFrames={ALABAMA_BANNED_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="AlabamaWorkforce"
      component={AlabamaWorkforce}
      durationInFrames={ALABAMA_WORKFORCE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="AlabamaWin"
      component={AlabamaWin}
      durationInFrames={ALABAMA_WIN_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Apollo8"
      component={Apollo8}
      durationInFrames={APOLLO8_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="TruceShort"
      component={TruceShort}
      durationInFrames={TRUCE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="HailMelon"
      component={HailMelon}
      durationInFrames={HAIL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SuperBowlShort"
      component={SuperBowlShort}
      durationInFrames={SUPERBOWL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="RoyalRumbleShort"
      component={RoyalRumbleShort}
      durationInFrames={ROYAL_RUMBLE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="WarGamesShort"
      component={WarGamesShort}
      durationInFrames={WARGAMES_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="ThemistoclesShort"
      component={ThemistoclesShort}
      durationInFrames={THEMISTOCLES_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="FuryUsykShort"
      component={FuryUsykShort}
      durationInFrames={FURY_USYK_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="AustinBeerTruckShort"
      component={AustinBeerTruckShort}
      durationInFrames={AUSTIN_BEER_TRUCK_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ussr1991Short"
      component={Ussr1991Short}
      durationInFrames={USSR_1991_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="BastogneShort"
      component={BastogneShort}
      durationInFrames={BASTOGNE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SantaSuitShort"
      component={SantaSuitShort}
      durationInFrames={SANTA_SUIT_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="ChristmasBanShort"
      component={ChristmasBanShort}
      durationInFrames={CHRISTMAS_BAN_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SunglassesSpyShort"
      component={SunglassesSpyShort}
      durationInFrames={SUNGLASSES_SPY_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="MasvidalKneeShort"
      component={MasvidalKneeShort}
      durationInFrames={MASVIDAL_KNEE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SnowplowGameShort"
      component={SnowplowGameShort}
      durationInFrames={SNOWPLOW_GAME_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="NbaCupShort"
      component={NbaCupShort}
      durationInFrames={NBA_CUP_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="BenavidezScaleShort"
      component={BenavidezScaleShort}
      durationInFrames={BENAVIDEZ_SCALE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="CharTest" component={CharTest} durationInFrames={CHAR_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
