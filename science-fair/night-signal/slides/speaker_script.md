# Night Signal — speaker script

Target: 8 min 55 s spoken (limit 7–10 min) + 3 min questions.

| # | Slide | Time | Running |
|---|---|---|---|
| 1 | Title | 15 s | 0:15 |
| 2 | Why it matters | 40 s | 0:55 |
| 3 | How it works | 35 s | 1:30 |
| 4 | My question | 40 s | 2:10 |
| 5 | What I built | 35 s | 2:45 |
| 6 | From finger to file | 30 s | 3:15 |
| 7 | The app | 30 s | 3:45 |
| 8 | How I'll test it | 45 s | 4:30 |
| 9 | Good readings only | 35 s | 5:05 |
| 10 | A dip is a clue | 35 s | 5:40 |
| 11 | What I'll measure | 40 s | 6:20 |
| 12 | Am I right? | 35 s | 6:55 |
| 13 | What could go wrong | 40 s | 7:35 |
| 14 | How the project changed | 30 s | 8:05 |
| 15 | Where I am now | 25 s | 8:30 |
| 16 | Conclusion | 25 s | 8:55 |

## 1. Title  (15 s)

Hi, I'm Gabriel. My project is called Night Signal. I built a wearable that reads how much oxygen is in your blood, and I'm testing how accurate it really is.

## 2. Why it matters  (40 s)

Quick question: how does your body get oxygen to your muscles? Your red blood cells carry it, kind of like buses carrying passengers. SpO2 is the percentage of seats that are filled. When you're healthy and sitting still, it's usually 95 to 100 percent. You can measure it with a clip on your finger, and now even smartwatches claim to. But cheap sensors can be fooled, by moving, by cold hands, even by skin colour. So I built my own and I'm testing how close it gets to a real one.

## 3. How it works  (35 s)

So how can a sensor see oxygen? It shines two lights into your fingertip, a red one and an infrared one you can't see. Blood that's full of oxygen soaks up less red light than blood that isn't. The sensor compares the two lights and works out the SpO2. And every heartbeat makes the signal pulse, so it gets your heart rate too. It's the same trick as the clip a nurse puts on your finger.

## 4. My question  (40 s)

Here's my question: how close do my wearable's readings get to a real finger oximeter, one that's authorized by Health Canada? And can my software spot short oxygen dips? My guess is that if I wear it properly and only keep the good readings, 95 percent of them will be within 3 points of the real one. A point is just one percent on the oxygen scale. What I change is which device is measuring. What I measure is the gap between them. And I keep everything else the same: same person, same finger, same room.

## 5. What I built  (35 s)

This is what I built. A light sensor sits on your fingertip in a little velcro cuff, and wires run to a small computer, an ESP32, in an armband. It takes one reading every second. The parts cost about 82 dollars per wearable, and almost everything just plugs together. The animation is my 3D model of a smaller, sealed version I'd like to build later.

## 6. From finger to file  (30 s)

Here's how the data travels. The finger sensor sends its light readings to the ESP32, which works out oxygen and pulse every second and sends them over Bluetooth or USB to my app. Before every test, the device checks itself and has to say READY. If there's no finger, or a sensor is broken, it tells me. So far I've only tested that on a simulated device.

## 7. The app  (30 s)

This is my app. The Night screen shows the oxygen line through the night, with every dip marked in red. The Live screen connects to the wearable and shows readings every second. It saves the same file my analysis uses, so every number can be checked. Right now everything you see is practice data, and it's labelled that way. You can scan the code and try it.

## 8. How I'll test it  (45 s)

Here's how I'll test it. First, permission: my teacher, the ethics committee and a signed consent form, and nothing happens before that, not even on me. Then I sit still for thirty minutes with my wearable on one finger and the real oximeter on the other hand, and I write down both readings every two minutes. That's fifteen pairs per session, over several days. Bad readings get thrown out automatically. If it's approved, I'll also wear it at night and try a few short breath-holds while sitting, twenty seconds at most, with an adult watching.

## 9. Good readings only  (35 s)

Not every reading counts. Each one has to pass four checks: is a finger on the sensor, does the sensor say the reading is OK, does the number make sense, and was I sitting still? If not, it's thrown out. Then, to count oxygen dips fairly, I divide by the hours of good data, not hours in bed. If the sensor slipped off for an hour, that hour shouldn't count.

## 10. A dip is a clue  (35 s)

Now, an important point. Sleep apnea is when your breathing stops again and again while you sleep. Doctors diagnose it in a sleep lab with sensors on your nose, chest and head. My device only sees oxygen and pulse. A dip could just be me moving, and some apneas don't cause a dip at all. So a dip is a clue, not a diagnosis, and my project never says whether someone has sleep apnea.

## 11. What I'll measure  (40 s)

This is what I'll measure. The average gap tells me if my wearable reads high or low. The 95 percent range tells me how far apart the two usually are. I'll also check heart rate, how much of the data is good, and how many oxygen dips it finds per hour of good data. The numbers you see now are from fake, simulated data. They only prove my code works. The real ones come after testing.

## 12. Am I right?  (35 s)

Here's how I'll know if I'm right. In this chart, each dot is one pair of readings taken at the same moment, and the green band is plus or minus three points. If 95 percent of the dots land inside the band, my guess passes. With practice data they do, but that proves nothing yet. On the right is the oxygen line through a night, with each dip in red.

## 13. What could go wrong  (40 s)

What could go wrong? Lots of things can fool the sensor: moving, a cuff that's too tight, cold hands, even room light. Research has found that oximeters can read too high on darker skin. And even the real oximeter is only accurate to about two points. My test has limits too: there's only one person, me; sitting awake isn't sleeping; holding your breath isn't sleep apnea; and nobody can check the dips at night.

## 14. How the project changed  (30 s)

My project changed a lot. In September, I said my wearable could catch sleep apnea, and I showed fake numbers as if they were real results. Then my teacher asked a great question: how would I tell an oxygen dip from a real apnea? Honestly, with just oxygen and pulse, I can't. So now I test how accurate the wearable is and count oxygen dips, and every fake number is labelled.

## 15. Where I am now  (25 s)

Here's where I am. The design, the code, the app and the parts check are done, and my teacher agreed to the new plan. Next: the approvals, building it, testing it over several days, and having real results by January eleventh.

## 16. Conclusion  (25 s)

So, no conclusion yet, because I haven't tested it on a real person. When I do, I'll be able to say how close a homemade sensor gets to a real one and how much of the data is good. What it will never tell you is whether someone has sleep apnea. Thanks for listening! Any questions?

## Appendix slides (A–D) and bibliography are in the deck but not presented.
