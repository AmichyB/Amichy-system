# ממלכת הבועות · Bubble Kingdom

משחק מקלחת קסום בעברית. הפיה נוני מדברת, שואלת ומקשיבה לתשובות, והילדה מצילה יצור קסום בזמן שהיא מתקלחת: מורידים בגדים, מכוונים מים, חופפים, מסתבנים, שוטפים ומצחצחים שיניים. בכל פעם מקום, יצור, חידה ואוצר אחרים.

## איך מפעילים

1. פותחים את המשחק בדפדפן **Chrome** (באנדרואיד או במחשב). כדי שיהיה קל למצוא אותו: בתפריט ⋮ בוחרים "הוספה למסך הבית".
2. לפני המקלחת לוחצים על **בדיקת מיקרופון**, מאשרים את המיקרופון ורואים שהפיה שומעת.
3. מניחים את הטלפון במקום יבש, קרוב למקלחת, מגבירים ווליום ולוחצים **יוצאים להרפתקה**.

אם הפיה לא שמעה תשובה, המשחק ממשיך לבד אחרי כמה שניות. אם המסך כבה והמיקרופון נרדם, נגיעה אחת במסך מעירה אותו.

מסך **ניהול המשחק** (בתחתית המסך הראשי) מאפשר להפעיל ולכבות שלבים, לשנות זמנים, להאזין לכל משפט ולכתוב הערה, ולראות ביומן השמיעה מה המיקרופון שמע בכל משחק.

## How it is built

A static folder, no build step:

- `index.html` page and styles · `game.js` the engine · `adventures/` the stories (`common.js` is shared by all, `bubbles.js` is the Bubble Kingdom) · `audio/f/` one recording per line.
- Installable and usable offline after the first visit (`manifest.webmanifest`, `sw.js`). Progress is saved on the device.
- Speech: recorded voice out; in, Claude's dictation when the page runs as a Claude artifact, otherwise the browser's Hebrew speech recognition. Every question also has buttons and a time limit.

Host the folder on any static host. With GitHub Pages: **Settings → Pages → Deploy from a branch**, choose the branch and `/ (root)`.

Adding an adventure, recording lines, tests and publishing are described in [CLAUDE.md](CLAUDE.md).
