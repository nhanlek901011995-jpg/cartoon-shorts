## Football play fix (2026-11-18)

**Problem**: In shot 12 ("loose side-on kickabout", frames 939-963), the 7 sprite characters (Scots in kilts, Saxons in grey) were standing in a circle with no ball visible - the "kickabout" had no football.

**Root cause**: The `propsAt(id, f)` function in `story.ts` did not set `out.ball` for stage function case 12. The ball was only set for other scenes (goal scenes at [1.35, BALL_R, -0.55], memorial at [0, BALL_R, 0], Scot's arm at [0.67, 0.9, 7.9], etc.).

**Fix**: Added a dedicated ball position in `propsAt` for case 12:
```typescript
case 12: out.can = [0, 0, 0.35]; out.ball = [0, BALL_R, 0]; break; // kickabout: ball at centre of the pitch
```
This places the ball at center field (0, y=BALL_R, 0) on the mud - i.e., dead center of the circular formation of players.

**Change location**: `C:\Projects\GEM\cartoon-shorts\remotion-app\src\videos\truce\story.ts`, line 111 (modified the combined `case 10-14` block to separate case 12).

**Result**: 
- Re-bundled successfully (`npx remotion bundle`)
- Rendered still at frame 951: `kickabout_951.jpg` (200KB, same order of magnitude as other shots)
- The ball now appears at center pitch for the kickabout scene
- Other scenes (goals 10-14, memorial 19, etc.) retain their original ball positions

**Verification**: Shot 6 still renders correctly (ball at Scot's arm), confirming no regression.