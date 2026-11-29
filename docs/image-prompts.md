# Landscape asset prompts

Generated using the built-in imagegen tool. JPEG deliverables are saved in `app/assets/`. Each scene was generated separately, then resized/cropped to 1920 × 1080 and optimized as JPEG. The original generated PNGs were preserved.

Shared prompt: **Use case: photorealistic-natural. Asset type: wide 16:9 landscape background for a TV weather app. Realistic professional landscape photograph, beautiful fine detail, nature documentary aesthetic. Peaceful composition with lower corners visually quiet for a later white clock and weather overlay. No text, UI, labels, borders, logos, people or buildings.**

| Asset | Scene prompt |
|---|---|
| clear | Tranquil alpine lake, layered distant mountain ridges, green meadow and pine forest, broad blue sky with small soft white clouds in sunny daylight. |
| clear2 | Clear sunny daylight on a rocky ocean coastline, turquoise surf, rolling green headlands and small white clouds. |
| cloudy | Soft overcast daylight, layers of gray clouds over a serene green coastal valley and still lake, rolling hills and natural lush foliage. No direct sunlight. |
| cloudy2 | Overcast moody daylight on wide rolling green hills and a winding river, dense soft gray clouds without rain. |
| rain | Rain in a lush temperate forest valley with a lake, distant hills partly obscured by rain, wet foreground rocks and rain ripples, deeply overcast sky. |
| rain2 | Gentle visible rain across a misty temperate woodland river, wet stones, deep evergreen trees and gray rainy sky. |
| snow | Winter snowfall in an alpine valley with snow-covered pines, a partly frozen lake, gentle snowflakes and a pale overcast sky. |
| snow2 | Snow falling over countryside with frosted birch trees and distant snow-covered hills, muted winter overcast light. |
| storm | Thunderstorm approaching a mountain valley and lake, towering dark clouds, distant subtle lightning bolt and sweeping rain curtains. No destruction. |
| storm2 | Thunderstorm over a vast prairie and rolling hills, distant lightning below majestic dark thunderheads, rain curtains and natural dramatic light. |
| night | Serene mountain lake at night, moonlight on water, pine forest silhouettes, navy sky, subtle stars and thin clouds. Realistic night exposure, no daylight. |
| night2 | Rocky ocean coastline in natural moonlight, silver light on dark blue waves, distant headlands and subtle stars. No daylight. |

## Version 1.1 edits and lunar texture

The built-in imagegen tool edited each night scene separately: preserve its landscape, framing and nighttime realism; remove the fixed moon, halo, bright vertical water reflection, obvious star points and bright clouds; fill the sky with clean dark blue and the water with dim ambient reflections. The results are `app/assets/night-moonless.jpg` and `night2-moonless.jpg`. The original night files are preserved but excluded from the widget through `.packageignore`.

The built-in tool also generated an isolated photorealistic, fully illuminated gray lunar disk, centered on a transparent square, with natural maria/crater texture and no halo, stars, text or labels. `app/assets/moon.png` stores the optimized texture; `app/vendor/moon-texture.js` embeds it as a data URL so local-file canvas security does not block phase shading. This artwork supplies surface detail; SunCalc and the renderer supply the actual illumination/phase. The original generated PNGs remain preserved.
