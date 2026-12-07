// Units 2 onward. They share homeFixture(), a home folder with text files, a log and a CSV to work on.
function homeFixture() {
  const log = ['08:00 INFO server started', '08:05 INFO user login', '08:07 ERROR disk almost full', '08:10 INFO backup done', '08:12 WARN slow response', '08:15 ERROR database timeout',
    '08:20 INFO user logout', '08:25 INFO cache cleared', '08:30 ERROR disk full', '08:35 INFO server stopped', '08:40 INFO server started', '08:45 INFO user login'];
  return {
    cwd: '/home/user', env: { HOME: '/home/user', USER: 'user' },
    dirs: ['/home/user', '/home/user/docs', '/home/user/projects', '/home/user/photos', '/home/user/logs', '/tmp', '/etc'],
    files: [
      ['/home/user/readme.txt', { content: 'Welcome to Linux!\n' }],
      ['/home/user/notes.txt', { content: 'buy milk\ncall mom\nlearn grep\n' }],
      ['/home/user/fruits.txt', { content: 'banana\napple\ncherry\napple\nbanana\napple\n' }],
      ['/home/user/people.csv', { content: 'name,city,age\ndana,haifa,31\nomer,tel-aviv,27\nnoa,haifa,25\nyossi,eilat,40\n' }],
      ['/home/user/.bashrc', { content: 'alias ll="ls -l"\n' }],
      ['/home/user/logs/app.log', { content: log.join('\n') + '\n' }],
      ['/home/user/projects/app.py', { content: 'print("hi")\n' }],
      ['/home/user/projects/.env', { content: 'MODE=dev\n' }],
      ['/home/user/docs/todo.txt', { content: 'learn cd\nlearn grep\n' }],
      ['/home/user/docs/cv.pdf', { content: 'pdf\n' }],
      ['/home/user/photos/cat.jpg', { content: 'jpg\n' }],
      ['/home/user/photos/dog.jpg', { content: 'jpg\n' }],
    ],
    history: [], aliases: { ll: 'ls -l' },
  };
}
function sizesFixture() { const fx = homeFixture(); fx.files.push(['/home/user/sizes.txt', { content: '10\n9\n100\n25\n' }]); return fx; }
// Terminal goals compare against what the simulator itself prints, never a hand-written answer.
function outputOf(cmd, setup = []) { const sh = new Shell(homeFixture()); for (const c of setup) sh.run(c); return sh.run(cmd).out; }
const printed = (log, cmd, setup) => { const want = outputOf(cmd, setup).trim(); return !!want && log.some(l => l.out.trim() === want); };
const fileIs = (sh, path, content) => sh.files.get(path)?.content === content;
const WHAT = T('מה תדפיס הפקודה?', 'What will this print?');
const READ = T('קראו והשלימו את המשפט', 'Read and complete the sentence');
const CHALLENGE = T('אתגר היחידה', 'Unit challenge');

const UNIT_2 = {
  section: 1, unit: 2, exams: ['L103.1', 'E013.2', 'S3', 'C2.1'], title: T('קריאת קבצים', 'Reading files'), subtitle: T('קוראים קבצים מההתחלה ומהסוף', 'Reading files from the start and the end'), color: 'purple', fixture: homeFixture,
  lessons: [
    { title: T('cat', 'cat'), exercises: [
      { type: 'teach', known: true, cmd: 'cat', name: 'concatenate', text: T('כבר השתמשתם בה באתגר. היא מדפיסה את כל התוכן של קובץ למסך.', 'You already used it in the challenge. It prints the whole content of a file to the screen.'), demo: [[], 'cat notes.txt'] },
      { type: 'output', prompt: WHAT, cmd: 'cat readme.txt', wrongCmds: ['cat notes.txt'], wrongText: ['readme.txt', 'cat: readme.txt: No such file or directory'] },
      { type: 'sentence', prompt: READ, text: T('הפקודה ___ מדפיסה את כל התוכן של קובץ.', 'The ___ command prints the whole content of a file.'), options: ['cat', 'ls', 'pwd'], answer: 'cat' },
      { type: 'choice', prompt: T('איזו פקודה מציגה את התוכן של קובץ?', 'Which command shows what is inside a file?'), options: ['cat', 'ls', 'cd', 'pwd'], answer: 'cat',
        why: { ls: T('ls מציגה שמות של קבצים, לא את מה שכתוב בהם.', 'ls shows file names, not what is written in them.'), cd: T('cd עוברת לתיקייה.', 'cd moves you to a folder.'), pwd: T('pwd מדפיסה איפה אתם.', 'pwd prints where you are.') } },
      { type: 'tiles', prompt: T('הציגו את התוכן של todo.txt שבתיקייה docs', 'Show what is inside todo.txt in the docs folder'), answer: 'cat docs/todo.txt', tiles: ['cat', 'docs/todo.txt', 'ls', 'todo.txt/docs', 'cd'] },
      { type: 'output', prompt: WHAT, setup: ['cd docs'], cmd: 'cat todo.txt', wrongCmds: ['cat ../notes.txt'], wrongText: ['todo.txt', 'learn cd'] },
      { type: 'terminal', prompt: T('קראו מה כתוב בקובץ notes.txt', 'Read what notes.txt says'), hint: T('cat ואחריה שם הקובץ', 'cat followed by the file name'), goal: (sh, log) => printed(log, 'cat notes.txt'), solve: ['cat notes.txt'] },
    ] },
    { title: T('head ו־tail', 'head and tail'), exercises: [
      { type: 'teach', cmd: 'head', name: 'head', text: T('מדפיסה רק את השורות הראשונות של קובץ. ‎-n קובע כמה. בלי ‎-n מקבלים 10.', 'Prints only the first lines of a file. -n sets how many. Without -n you get 10.'), demo: [[], 'head -n 3 logs/app.log'] },
      { type: 'output', prompt: WHAT, cmd: 'head -n 2 logs/app.log', wrongCmds: ['tail -n 2 logs/app.log', 'head -n 3 logs/app.log'] },
      { type: 'sentence', prompt: READ, text: T('כדי לראות את השורות האחרונות של קובץ משתמשים ב־___.', 'To see the last lines of a file, use ___.'), options: ['tail', 'head', 'cat'], answer: 'tail' },
      { type: 'teach', cmd: 'tail', name: 'tail', text: T('מדפיסה את השורות האחרונות. שימושית ללוגים, כי הדברים החדשים נמצאים בסוף.', 'Prints the last lines. Handy for logs, because new entries are at the end.'), demo: [[], 'tail -n 3 logs/app.log'] },
      { type: 'choice', prompt: T('רוצים לראות את 5 השורות האחרונות בלוג. מה מריצים?', 'You want the last 5 lines of a log. What do you run?'), options: ['tail -n 5 logs/app.log', 'head -n 5 logs/app.log', 'cat -n 5 logs/app.log', 'tail logs/app.log 5'], answer: 'tail -n 5 logs/app.log',
        why: { 'head -n 5 logs/app.log': T('head מתחילה מההתחלה, לא מהסוף.', 'head starts from the top, not the end.'), 'cat -n 5 logs/app.log': T('‎-n של cat ממספרת שורות. היא לא בוחרת כמה.', 'cat -n numbers lines. It does not pick how many.'), 'tail logs/app.log 5': T('המספר בא אחרי ‎-n, לפני שם הקובץ.', 'The number goes after -n, before the file name.') } },
      { type: 'fill', prompt: T('השלימו כדי לראות רק את השורה הראשונה (בקובץ ‎people.csv)', 'Fill in to see only the first line (in people.csv)'), before: 'head ', after: ' 1 people.csv', options: ['-n', '-a', '-l', '~'], answer: '-n' },
      { type: 'terminal', prompt: T('הציגו את 4 השורות הראשונות של logs/app.log', 'Show the first 4 lines of logs/app.log'), hint: T('head -n 4 ואחריה הנתיב', 'head -n 4, then the path'), goal: (sh, log) => printed(log, 'head -n 4 logs/app.log'), solve: ['head -n 4 logs/app.log'] },
    ] },
    { title: T('wc ו־file', 'wc and file'), exercises: [
      { type: 'teach', cmd: 'wc -l', name: 'word count', text: T('סופרת שורות בקובץ. בלי ‎-l היא מראה שורות, מילים ותווים.', 'Counts the lines in a file. Without -l it shows lines, words and characters.'), demo: [[], 'wc -l fruits.txt'] },
      { type: 'output', prompt: WHAT, cmd: 'wc -l notes.txt', wrongCmds: ['wc -l fruits.txt'], wrongText: ['notes.txt 3', '3 lines'] },
      { type: 'sentence', prompt: READ, text: T('הפקודה wc ___ סופרת כמה שורות יש בקובץ.', 'wc ___ counts how many lines a file has.'), options: ['-l', '-n', '-a'], answer: '-l' },
      { type: 'choice', prompt: T('מה מראה המספר בפלט של wc -l?', 'What does the number in wc -l output show?'), plain: true,
        options: [T('כמה שורות יש בקובץ', 'How many lines the file has'), T('כמה מילים יש בקובץ', 'How many words the file has'), T('הגודל של הקובץ בקילובייט', 'The file size in kilobytes'), T('מספר השורה האחרונה ששונתה', 'The number of the last changed line')],
        why: [null, T('מילים סופרים עם wc -w.', 'Words are counted with wc -w.'), T('wc -c סופרת בתים, לא קילובייטים.', 'wc -c counts bytes, not kilobytes.'), T('wc לא יודעת מה שונה בקובץ.', 'wc does not know what changed in a file.')] },
      { type: 'teach', cmd: 'file', name: 'file type', text: T('אומרת מה סוג הקובץ: טקסט, תיקייה, תמונה ועוד. היא לא סומכת על הסיומת.', 'Tells you what kind of file it is: text, folder, image and more. It does not trust the extension.'), demo: [[], 'file readme.txt docs'] },
      { type: 'output', prompt: WHAT, cmd: 'file docs', wrongCmds: ['ls docs', 'file readme.txt'], wrongText: ['docs: ASCII text'] },
      { type: 'tiles', prompt: T('ספרו כמה שורות יש ב־people.csv', 'Count the lines in people.csv'), answer: 'wc -l people.csv', tiles: ['wc', '-l', 'people.csv', '-n', 'head', 'cat'] },
    ] },
    { title: T('cat -n וחזרה', 'cat -n and review'), exercises: [
      { type: 'teach', cmd: 'cat -n', name: 'number', text: T('מדפיסה את הקובץ עם מספר לפני כל שורה.', 'Prints the file with a number before each line.'), demo: [[], 'cat -n notes.txt'] },
      { type: 'match', prompt: T('התאימו כל פקודה למה שהיא עושה', 'Match each command to what it does'), pairs: [['cat', T('מדפיסה את כל הקובץ', 'prints the whole file')], ['head', T('השורות הראשונות', 'the first lines')], ['tail', T('השורות האחרונות', 'the last lines')], ['wc -l', T('סופרת שורות', 'counts lines')]] },
      { type: 'sentence', prompt: READ, text: T('cat ___ מדפיסה את הקובץ עם מספר לפני כל שורה.', 'cat ___ prints the file with a number before each line.'), options: ['-n', '-l', '-a'], answer: '-n' },
      { type: 'output', prompt: WHAT, cmd: 'tail -n 1 people.csv', wrongCmds: ['head -n 1 people.csv', 'tail -n 2 people.csv'] },
      { type: 'tiles', prompt: T('הציגו את 3 השורות האחרונות של logs/app.log', 'Show the last 3 lines of logs/app.log'), answer: 'tail -n 3 logs/app.log', tiles: ['tail', '-n', '3', 'logs/app.log', 'head', '-l'] },
      { type: 'choice', prompt: T('איזו פקודה תגיד אם cv.pdf הוא באמת PDF?', 'Which command tells you if cv.pdf really is a PDF?'), options: ['file docs/cv.pdf', 'cat docs/cv.pdf', 'wc docs/cv.pdf', 'ls docs/cv.pdf'], answer: 'file docs/cv.pdf',
        why: { 'cat docs/cv.pdf': T('cat מדפיסה את התוכן, אבל לא אומרת מה סוג הקובץ.', 'cat prints the content but does not say what type the file is.'), 'wc docs/cv.pdf': T('wc רק סופרת.', 'wc only counts.'), 'ls docs/cv.pdf': T('ls רק מראה שהקובץ קיים.', 'ls only shows that the file exists.') } },
      { type: 'terminal', ask: T('כמה שורות יש?', 'How many lines?'), prompt: T('כמה שורות יש ב־logs/app.log? בדקו בטרמינל', 'How many lines are in logs/app.log? Check in the terminal'), hint: T('wc -l ואחריה הנתיב', 'wc -l, then the path'), goal: (sh, log) => printed(log, 'wc -l logs/app.log'), solve: ['wc -l logs/app.log'] },
    ] },
  ],
  boss: { title: CHALLENGE, text: T('השרת נפל. קראו את הלוג וגלו מה קרה בסוף.', 'The server went down. Read the log and find out what happened at the end.'), exercises: [
    { type: 'terminal', prompt: T('הציגו את 3 השורות האחרונות של logs/app.log', 'Show the last 3 lines of logs/app.log'), hint: T('tail -n 3 ואחריה הנתיב', 'tail -n 3, then the path'), goal: (sh, log) => printed(log, 'tail -n 3 logs/app.log'), solve: ['tail -n 3 logs/app.log'] },
    { type: 'terminal', ask: T('כמה שורות יש?', 'How many lines?'), prompt: T('ספרו כמה שורות יש בקובץ logs/app.log', 'Count the lines in logs/app.log'), hint: T('wc -l ואחריה הנתיב logs/app.log', 'wc -l, then the path logs/app.log'), goal: (sh, log) => printed(log, 'wc -l logs/app.log'), solve: ['wc -l logs/app.log'] },
    { type: 'terminal', prompt: T('הציגו את כל logs/app.log עם מספר לפני כל שורה', 'Show all of logs/app.log with a number before each line'), hint: T('cat -n ואחריה הנתיב', 'cat -n, then the path'), goal: (sh, log) => printed(log, 'cat -n logs/app.log'), solve: ['cat -n logs/app.log'] },
  ] },
};

const UNIT_3 = {
  section: 1, unit: 3, exams: ['L103.3', 'R', 'F', 'E012.4', 'S3', 'C2.1'], title: T('יוצרים ומזיזים', 'Making and moving'), subtitle: T('תיקיות, העתקה, העברה ומחיקה', 'Folders, copying, moving and deleting'), color: 'blue', fixture: homeFixture,
  lessons: [
    { title: T('mkdir', 'mkdir'), exercises: [
      { type: 'teach', cmd: 'mkdir', name: 'make directory', text: T('יוצרת תיקייה חדשה. אין פלט, אבל ls תראה אותה.', 'Creates a new folder. No output, but ls will show it.'), demo: [['mkdir music'], 'ls'] },
      { type: 'output', prompt: T('מה תדפיס ls אחרי הפקודה הזו?', 'What will ls print after this command?'), setup: ['mkdir music'], cmd: 'ls', wrongCmds: ['ls docs'], wrongText: ['docs\nfruits.txt\nlogs\nnotes.txt\npeople.csv\nphotos\nprojects\nreadme.txt', 'music'] },
      { type: 'sentence', prompt: READ, text: T('כדי ליצור תיקייה חדשה כותבים ___ ואחריו את השם שלה.', 'To create a new folder, type ___ and then its name.'), options: ['mkdir', 'cd', 'cp'], answer: 'mkdir' },
      { type: 'choice', prompt: T('איזו פקודה יוצרת תיקייה בשם backup?', 'Which command creates a folder named backup?'), options: ['mkdir backup', 'cd backup', 'ls backup', 'cat backup'], answer: 'mkdir backup',
        why: { 'cd backup': T('cd נכנסת לתיקייה שכבר קיימת.', 'cd goes into a folder that already exists.'), 'ls backup': T('ls מציגה מה יש בתיקייה קיימת.', 'ls shows what is in an existing folder.'), 'cat backup': T('cat קוראת קבצים.', 'cat reads files.') } },
      { type: 'teach', cmd: 'mkdir -p', name: 'parents', text: T('יוצרת כמה רמות של תיקיות בבת אחת.', 'Creates several levels of folders at once.'), demo: [['mkdir -p a/b/c'], 'find a'] },
      { type: 'fill', prompt: T('השלימו כדי ליצור את כל התיקיות בנתיב', 'Fill in to create every folder in the path'), before: 'mkdir ', after: ' 2024/june/photos', options: ['-p', '-a', '-n', '..'], answer: '-p' },
      { type: 'terminal', prompt: T('צרו תיקייה בשם music והיכנסו אליה', 'Create a folder named music and go into it'), hint: T('קודם יוצרים את התיקייה עם mkdir, ואז נכנסים אליה עם cd.', 'First create the folder with mkdir, then go into it with cd.'), goal: sh => sh.cwd === '/home/user/music', solve: ['mkdir music', 'cd music'] },
    ] },
    { title: T('cp', 'cp'), exercises: [
      { type: 'teach', cmd: 'cp', name: 'copy', text: T('מעתיקה קובץ. קודם המקור, אחר כך היעד. המקור נשאר במקומו.', 'Copies a file. Source first, then destination. The source stays where it was.'), demo: [['cp notes.txt notes.bak'], 'ls'] },
      { type: 'output', prompt: T('בתיקייה docs יש cv.pdf ו־todo.txt. מה תדפיס ls docs אחרי ההעתקה?', 'The docs folder has cv.pdf and todo.txt. What will ls docs print after the copy?'), setup: ['cp readme.txt docs'], cmd: 'ls docs', wrongText: ['cv.pdf\ntodo.txt', 'readme.txt'] },
      { type: 'sentence', prompt: READ, text: T('הפקודה ___ מעתיקה קובץ, והמקור נשאר במקומו.', 'The ___ command copies a file, and the original stays where it was.'), options: ['cp', 'mv', 'rm'], answer: 'cp' },
      { type: 'choice', prompt: T('אחרי cp notes.txt docs, איפה נמצא notes.txt?', 'After cp notes.txt docs, where is notes.txt?'), plain: true,
        options: [T('גם בבית וגם ב־docs', 'Both at home and in docs'), T('רק ב־docs', 'Only in docs'), T('רק בבית', 'Only at home'), T('בשום מקום, הוא נמחק', 'Nowhere, it was deleted')],
        why: [null, T('ככה עובדת mv. cp משאירה את המקור.', 'That is what mv does. cp leaves the source.'), T('cp יצרה עותק חדש ב־docs.', 'cp made a new copy in docs.'), T('cp אף פעם לא מוחקת.', 'cp never deletes.')] },
      { type: 'tiles', prompt: T('העתיקו את notes.txt לתיקייה docs', 'Copy notes.txt into the docs folder'), answer: 'cp notes.txt docs', tiles: ['cp', 'notes.txt', 'docs', 'mv', 'rm'] },
      { type: 'output', prompt: T('מה תדפיס cat copy.txt?', 'What will cat copy.txt print?'), setup: ['cp notes.txt copy.txt'], cmd: 'cat copy.txt', wrongCmds: ['cat readme.txt'], wrongText: ['copy.txt', 'cat: copy.txt: No such file or directory'] },
      { type: 'terminal', prompt: T('צרו גיבוי: העתיקו את people.csv לקובץ people.bak', 'Make a backup: copy people.csv to people.bak'), hint: T('משתמשים ב־cp: קודם שם הקובץ המקורי, ואחריו השם של העותק החדש.', 'Use cp: first the name of the original file, then the name of the new copy.'),
        goal: sh => fileIs(sh, '/home/user/people.bak', outputOf('cat people.csv')) && sh.files.has('/home/user/people.csv'), solve: ['cp people.csv people.bak'] },
    ] },
    { title: T('mv ו־rm', 'mv and rm'), exercises: [
      { type: 'teach', cmd: 'mv', name: 'move', text: T('מעבירה קובץ למקום אחר, או משנה לו את השם. במקום הישן הוא כבר לא נמצא.', 'Moves a file somewhere else, or renames it. It is no longer in the old place.'), demo: [['mv notes.txt list.txt'], 'ls'] },
      { type: 'output', prompt: T('מה תדפיס ls אחרי ההעברה?', 'What will ls print after the move?'), setup: ['mv notes.txt docs'], cmd: 'ls', wrongCmds: ['ls docs'], wrongText: ['docs\nfruits.txt\nlogs\nnotes.txt\npeople.csv\nphotos\nprojects\nreadme.txt'] },
      { type: 'teach', cmd: 'rm', name: 'remove', text: T('מוחקת קובץ. אין סל מחזור: מה שנמחק, נעלם.', 'Deletes a file. There is no trash: what is deleted is gone.'), demo: [['rm readme.txt'], 'ls'] },
      { type: 'sentence', prompt: READ, text: T('הפקודה ___ מוחקת קובץ, ואין סל מחזור.', 'The ___ command deletes a file, and there is no trash.'), options: ['rm', 'mv', 'cp'], answer: 'rm' },
      { type: 'choice', prompt: T('איזו פקודה תשנה את השם של fruits.txt ל־food.txt?', 'Which command renames fruits.txt to food.txt?'), options: ['mv fruits.txt food.txt', 'cp fruits.txt food.txt', 'rm fruits.txt food.txt', 'mv food.txt fruits.txt'], answer: 'mv fruits.txt food.txt',
        why: { 'cp fruits.txt food.txt': T('cp תשאיר גם את fruits.txt.', 'cp would keep fruits.txt too.'), 'rm fruits.txt food.txt': T('rm מוחקת, היא לא משנה שמות.', 'rm deletes, it does not rename.'), 'mv food.txt fruits.txt': T('הסדר הפוך: קודם השם הישן, אחר כך החדש.', 'Wrong order: the old name first, then the new one.') } },
      { type: 'match', prompt: T('התאימו כל פקודה למה שהיא עושה', 'Match each command to what it does'), pairs: [['cp', T('מעתיקה', 'copies')], ['mv', T('מעבירה או משנה שם', 'moves or renames')], ['rm', T('מוחקת', 'deletes')], ['mkdir', T('יוצרת תיקייה', 'creates a folder')]] },
      { type: 'terminal', prompt: T('שנו את השם של fruits.txt ל־food.txt', 'Rename fruits.txt to food.txt'), hint: T('mv, קודם השם הישן', 'mv, the old name first'),
        goal: sh => sh.files.has('/home/user/food.txt') && !sh.files.has('/home/user/fruits.txt'), solve: ['mv fruits.txt food.txt'] },
    ] },
    { title: T('echo ו־*', 'echo and *'), exercises: [
      { type: 'teach', cmd: 'echo', name: 'echo', text: T('מדפיסה טקסט. עם > הטקסט נכתב לקובץ במקום למסך.', 'Prints text. With > the text goes into a file instead of the screen.'), demo: [['echo hello > hi.txt'], 'cat hi.txt'] },
      { type: 'output', prompt: T('מה תדפיס cat a.txt?', 'What will cat a.txt print?'), setup: ['echo hi > a.txt'], cmd: 'cat a.txt', wrongText: ['echo hi', 'a.txt', 'hi > a.txt'] },
      { type: 'teach', cmd: '*', name: 'wildcard', text: T('כוכבית מחליפה כל רצף של תווים. ‎*.txt אומר: כל מה שנגמר ב־.txt.', 'A star stands for any run of characters. *.txt means: anything ending in .txt.'), demo: [[], 'ls *.txt'] },
      { type: 'sentence', prompt: READ, text: T('הסימן ___ מחליף כל רצף של תווים בשם של קובץ.', 'The ___ sign stands for any run of characters in a file name.'), options: ['*', '~', '..'], answer: '*' },
      { type: 'output', prompt: T('בתיקייה photos יש cat.jpg ו־dog.jpg. מה תדפיס הפקודה?', 'The photos folder has cat.jpg and dog.jpg. What will this print?'), cmd: 'ls photos/*.jpg', wrongCmds: ['ls photos'], wrongText: ['photos/cat.jpg', '*.jpg'] },
      { type: 'tiles', prompt: T('מחקו את כל קבצי ה־.txt בתיקייה הנוכחית', 'Delete every .txt file in the current folder'), answer: 'rm *.txt', tiles: ['rm', '*.txt', '*', 'ls', '.txt'] },
      { type: 'terminal', prompt: T('צרו קובץ plan.txt שכתוב בו go', 'Create a file plan.txt that says go'), hint: T('echo מדפיסה את המילה, והסימן > שולח את הפלט לקובץ במקום למסך.', 'echo prints the word, and the > symbol sends the output to a file instead of the screen.'), goal: sh => fileIs(sh, '/home/user/plan.txt', 'go\n'), solve: ['echo go > plan.txt'] },
    ] },
  ],
  boss: { title: CHALLENGE, text: T('סדרו את הבית: גיבוי למה שחשוב, ומחיקה של מה שלא.', 'Tidy up your home: back up what matters, delete what does not.'), exercises: [
    { type: 'terminal', prompt: T('צרו תיקייה בשם backup', 'Create a folder named backup'), hint: T('הפקודה mkdir יוצרת תיקייה. אחריה כותבים את השם שביקשנו.', 'The mkdir command creates a folder. Write the requested name after it.'), goal: sh => sh.dirs.has('/home/user/backup'), solve: ['mkdir backup'] },
    { type: 'terminal', prompt: T('העתיקו את notes.txt ואת people.csv לתוך backup', 'Copy notes.txt and people.csv into backup'), setup: ['mkdir backup'], hint: T('ל־cp אפשר לתת כמה קבצים בבת אחת. התיקייה שאליה מעתיקים באה אחרונה.', 'cp can take several files at once. The destination folder comes last.'),
      goal: sh => sh.files.has('/home/user/backup/notes.txt') && sh.files.has('/home/user/backup/people.csv'), solve: ['cp notes.txt people.csv backup'] },
    { type: 'terminal', prompt: T('מחקו את כל קבצי ה־.jpg בתיקייה photos', 'Delete every .jpg file in photos'), hint: T('משתמשים ב־rm עם *, שמחליפה כל רצף של תווים. כותבים את שם התיקייה, לוכסן, ואז * וסיומת הקובץ.', 'Use rm with *, which stands for any run of characters. Write the folder name, a slash, then * and the file extension.'),
      goal: sh => ![...sh.files.keys()].some(p => p.startsWith('/home/user/photos/') && p.endsWith('.jpg')), solve: ['rm photos/*.jpg'] },
  ] },
};

const UNIT_4 = {
  section: 1, unit: 4, exams: ['L103.7', 'L104.7', 'R', 'E013.2'], title: T('מחפשים', 'Searching'), subtitle: T('מוצאים מילים בקבצים וקבצים בתיקיות', 'Finding words in files and files in folders'), color: 'green', fixture: homeFixture,
  lessons: [
    { title: T('grep', 'grep'), exercises: [
      { type: 'teach', cmd: 'grep', name: 'global regular expression print', text: T('מחפשת מילה בקובץ ומדפיסה רק את השורות שבהן היא מופיעה.', 'Searches a file for a word and prints only the lines that contain it.'), demo: [[], 'grep ERROR logs/app.log'] },
      { type: 'output', prompt: WHAT, cmd: 'grep haifa people.csv', wrongCmds: ['grep omer people.csv', 'cut -d , -f 1 people.csv'], wrongText: ['haifa\nhaifa'] },
      { type: 'sentence', prompt: READ, text: T('הפקודה ___ מדפיסה רק את השורות שמכילות מילה מסוימת.', 'The ___ command prints only the lines that contain a given word.'), options: ['grep', 'find', 'cat'], answer: 'grep' },
      { type: 'choice', prompt: T('איך מוצאים את השורות עם המילה milk ב־notes.txt?', 'How do you find the lines with the word milk in notes.txt?'), options: ['grep milk notes.txt', 'grep notes.txt milk', 'cat milk notes.txt', 'find milk notes.txt'], answer: 'grep milk notes.txt',
        why: { 'grep notes.txt milk': T('הסדר הפוך: קודם מה מחפשים, אחר כך איפה.', 'Wrong order: first what you look for, then where.'), 'cat milk notes.txt': T('cat מדפיסה הכול ולא מסננת.', 'cat prints everything and does not filter.'), 'find milk notes.txt': T('find מחפשת שמות של קבצים, לא תוכן.', 'find searches file names, not content.') } },
      { type: 'tiles', prompt: T('מצאו את כל שורות ה־WARN ב־logs/app.log', 'Find every WARN line in logs/app.log'), answer: 'grep WARN logs/app.log', tiles: ['grep', 'WARN', 'logs/app.log', 'cat', 'find'] },
      { type: 'output', prompt: WHAT, cmd: 'grep call notes.txt', wrongCmds: ['grep milk notes.txt', 'cat notes.txt'] },
      { type: 'terminal', prompt: T('הציגו רק את שורות ה־ERROR מתוך logs/app.log', 'Show only the ERROR lines from logs/app.log'), hint: T('grep ERROR ואחריה הנתיב', 'grep ERROR, then the path'), goal: (sh, log) => printed(log, 'grep ERROR logs/app.log'), solve: ['grep ERROR logs/app.log'] },
    ] },
    { title: T('האפשרויות של grep', 'grep options'), exercises: [
      { type: 'teach', cmd: 'grep -i', name: 'ignore case', text: T('מתעלמת מאותיות גדולות וקטנות: error, Error ו־ERROR נחשבות אותו דבר.', 'Ignores upper and lower case: error, Error and ERROR count as the same.'), demo: [[], 'grep -i error logs/app.log'] },
      { type: 'teach', cmd: 'grep -c', name: 'count', text: T('במקום להדפיס את השורות, סופרת כמה יש.', 'Instead of printing the lines, counts how many there are.'), demo: [[], 'grep -c ERROR logs/app.log'] },
      { type: 'output', prompt: WHAT, cmd: 'grep -c INFO logs/app.log', wrongCmds: ['grep -c ERROR logs/app.log', 'grep -c WARN logs/app.log'] },
      { type: 'sentence', prompt: READ, text: T('grep ___ מתעלמת מאותיות גדולות וקטנות.', 'grep ___ ignores upper and lower case.'), options: ['-i', '-v', '-c'], answer: '-i' },
      { type: 'teach', cmd: 'grep -v', name: 'invert', text: T('ההפך: מדפיסה את כל השורות שלא מכילות את המילה.', 'The opposite: prints every line that does not contain the word.'), demo: [[], 'grep -v INFO logs/app.log'] },
      { type: 'match', prompt: T('התאימו כל אפשרות למה שהיא עושה', 'Match each option to what it does'), pairs: [['grep -i', T('בלי הבדל בין גדולות לקטנות', 'ignores case')], ['grep -c', T('סופרת שורות מתאימות', 'counts matching lines')], ['grep -v', T('שורות שלא מתאימות', 'lines that do not match')], ['grep -n', T('עם מספרי שורות', 'with line numbers')]] },
      { type: 'fill', prompt: T('השלימו כדי לראות כל שורה שאין בה INFO (בקובץ ‎logs/app.log)', 'Fill in to see every line without INFO (in logs/app.log)'), before: 'grep ', after: ' INFO logs/app.log', options: ['-v', '-i', '-c', '-n'], answer: '-v' },
    ] },
    { title: T('find', 'find'), exercises: [
      { type: 'teach', cmd: 'find', name: 'find', text: T('מחפשת קבצים לפי שם, בתיקייה ובכל מה שבתוכה. ‎-name מקבלת שם או תבנית עם *.', 'Searches for files by name, in a folder and everything inside it. -name takes a name or a pattern with *.'), demo: [[], 'find . -name "*.jpg"'] },
      { type: 'output', prompt: WHAT, cmd: 'find . -name todo.txt', wrongText: ['docs/todo.txt', 'todo.txt', './todo.txt'] },
      { type: 'sentence', prompt: READ, text: T('הפקודה ___ מחפשת קבצים לפי שם, גם בתוך תיקיות.', 'The ___ command searches for files by name, inside folders too.'), options: ['find', 'grep', 'ls'], answer: 'find' },
      { type: 'choice', prompt: T('איזו פקודה תמצא את כל קבצי ה־.py?', 'Which command finds every .py file?'), options: ['find . -name "*.py"', 'grep . "*.py"', 'ls -name "*.py"', 'find "*.py" -name .'], answer: 'find . -name "*.py"',
        why: { 'grep . "*.py"': T('grep מחפשת בתוך קבצים, לא שמות.', 'grep searches inside files, not their names.'), 'ls -name "*.py"': T('ל־ls אין ‎-name.', 'ls has no -name.'), 'find "*.py" -name .': T('קודם איפה מחפשים, אחר כך ‎-name והתבנית.', 'First where to search, then -name and the pattern.') } },
      { type: 'teach', cmd: 'find -type d', name: 'type', text: T('‎-type d מוצאת רק תיקיות. ‎-type f מוצאת רק קבצים.', '-type d finds only folders. -type f finds only files.'), demo: [[], 'find . -type d'] },
      { type: 'tiles', prompt: T('מצאו את כל קבצי ה־.jpg מהתיקייה הנוכחית', 'Find every .jpg file from the current folder'), answer: 'find . -name "*.jpg"', tiles: ['find', '.', '-name', '"*.jpg"', 'grep', '-type'] },
      { type: 'terminal', prompt: T('מצאו איפה מסתתר הקובץ cv.pdf', 'Find where cv.pdf is hiding'), hint: T('find . -name ואחריה שם הקובץ', 'find . -name, then the file name'), goal: (sh, log) => log.some(l => /^find\b/.test(l.cmd) && l.out.trim().split('\n').every(x => /(^|\/)docs\/cv\.pdf$/.test(x))), solve: ['find . -name cv.pdf'] },
    ] },
    { title: T('חזרה', 'Review'), exercises: [
      { type: 'teach', cmd: 'grep -n', name: 'line number', text: T('מדפיסה לפני כל שורה שנמצאה את המספר שלה בקובץ, ואחריו נקודתיים.', 'Prints the line number in the file before each matching line, followed by a colon.'), demo: [[], 'grep -n ERROR logs/app.log'] },
      { type: 'output', prompt: WHAT, cmd: 'grep -n milk notes.txt', wrongCmds: ['grep milk notes.txt', 'grep -c milk notes.txt'] },
      { type: 'teach', cmd: 'grep -v', name: 'invert', known: true, text: T('כבר פגשתם את grep -v: היא הופכת את החיפוש, ומדפיסה רק את השורות שלא מכילות את המילה.', 'You already met grep -v: it turns the search around and prints only the lines that do not contain the word.'), demo: [[], 'grep -v INFO logs/app.log'] },
      { type: 'sentence', prompt: READ, text: T('grep ___ מדפיסה את השורות שלא מכילות את המילה.', 'grep ___ prints the lines that do not contain the word.'), options: ['-v', '-i', '-c'], answer: '-v' },
      { type: 'choice', prompt: T('מה ההבדל בין grep ל־find?', 'What is the difference between grep and find?'), plain: true,
        options: [T('grep מחפשת בתוך התוכן, find מחפשת שמות של קבצים', 'grep searches inside the content, find searches file names'), T('אין הבדל', 'There is no difference'), T('grep מחפשת שמות, find מחפשת תוכן', 'grep searches names, find searches content'), T('find עובדת רק בתיקיית הבית', 'find only works in the home folder')],
        why: [null, T('הן עונות על שאלות שונות: מה כתוב, ואיפה הקובץ.', 'They answer different questions: what is written, and where the file is.'), T('זה הפוך.', 'It is the other way round.'), T('find עובדת מכל תיקייה שתתנו לה.', 'find works from any folder you give it.')] },
      { type: 'output', prompt: WHAT, cmd: 'grep -v a fruits.txt', wrongCmds: ['grep a fruits.txt'], wrongText: ['banana\napple'] },
      { type: 'tiles', prompt: T('ספרו כמה שורות ERROR יש ב־logs/app.log', 'Count how many ERROR lines logs/app.log has'), answer: 'grep -c ERROR logs/app.log', tiles: ['grep', '-c', 'ERROR', 'logs/app.log', '-v', 'wc'] },
      { type: 'match', prompt: T('התאימו כל פקודה למה שהיא עושה', 'Match each command to what it does'), pairs: [['grep', T('מחפשת בתוך קבצים', 'searches inside files')], ['find', T('מחפשת קבצים לפי שם', 'finds files by name')], ['grep -n', T('מוסיפה מספרי שורות', 'adds line numbers')], ['find -type d', T('רק תיקיות', 'only folders')]] },
      { type: 'terminal', prompt: T('מי ב־people.csv גר ב־eilat?', 'Who in people.csv lives in eilat?'), hint: T('grep מחפשת טקסט בקובץ: קודם המילה שמחפשים, ואחריה שם הקובץ.', 'grep looks for text in a file: first the word you are looking for, then the file name.'), goal: (sh, log) => printed(log, 'grep eilat people.csv'), solve: ['grep eilat people.csv'] },
    ] },
  ],
  boss: { title: CHALLENGE, text: T('חקירה: מה השתבש בשרת, ואיפה הקבצים?', 'Investigation: what went wrong on the server, and where are the files?'), exercises: [
    { type: 'terminal', ask: T('כמה שורות ERROR יש?', 'How many ERROR lines?'), prompt: T('כמה שורות ERROR יש ב־logs/app.log? מצאו עם grep', 'How many ERROR lines are in logs/app.log? Find out with grep'), hint: T('האפשרות ‎-c של grep סופרת את השורות שנמצאו במקום להציג אותן.', 'The -c option of grep counts the matching lines instead of showing them.'), goal: (sh, log) => ['grep -c ERROR logs/app.log', 'grep ERROR logs/app.log', 'grep -n ERROR logs/app.log'].some(c => printed(log, c)), solve: ['grep -c ERROR logs/app.log'] },
    { type: 'terminal', prompt: T('הציגו כל שורה ב־logs/app.log שאינה INFO, עם מספרי שורות', 'Show every line of logs/app.log that is not INFO, with line numbers'), hint: T('אפשר לשלב: grep -vn', 'Options combine: grep -vn'), goal: (sh, log) => printed(log, 'grep -v -n INFO logs/app.log'), solve: ['grep -vn INFO logs/app.log'] },
    { type: 'terminal', prompt: T('מצאו את כל קבצי ה־.txt בכל התיקיות', 'Find every .txt file in every folder'), hint: T('find מחפשת בכל התיקיות. הנקודה אומרת להתחיל מכאן, וב־‎-name נותנים תבנית בגרשיים עם * לפני הסיומת.', 'find searches through every folder. A dot means start here, and -name takes a pattern in quotes with * before the extension.'), goal: (sh, log) => printed(log, 'find . -name "*.txt"'), solve: ['find . -name "*.txt"'] },
  ] },
};

const UNIT_5 = {
  section: 1, unit: 5, exams: ['L103.4', 'R', 'E013.2', 'S2', 'C1.5'], title: T('צינורות והפניות', 'Pipes and redirection'), subtitle: T('מחברים פקודות ושומרים פלט לקבצים', 'Chaining commands and saving output to files'), color: 'purple', fixture: homeFixture,
  lessons: [
    { title: T('הצינור |', 'The pipe |'), exercises: [
      { type: 'teach', cmd: '|', name: 'pipe', text: T('הצינור | לוקח את הפלט הרגיל של פקודה אחת (stdout) ומכניס אותו לקלט של הפקודה הבאה (stdin). הודעות שגיאה יוצאות בערוץ נפרד, stderr, ולא עוברות בצינור.', "The pipe | takes one command's normal output (stdout) and feeds it into the next command's input (stdin). Error messages go out on a separate channel, stderr, and do not travel down the pipe."), demo: [[], 'cat notes.txt | grep call'] },
      { type: 'output', prompt: WHAT, cmd: 'grep ERROR logs/app.log | wc -l', wrongCmds: ['grep -c INFO logs/app.log', 'wc -l logs/app.log'] },
      { type: 'sentence', prompt: READ, text: T('הסימן ___ מעביר את ה־stdout של פקודה אחת ל־stdin של הפקודה הבאה.', 'The ___ sign sends one command\'s stdout into the next command\'s stdin.'), options: ['|', '>', '>>'], answer: '|' },
      { type: 'choice', prompt: T('ב־cat notes.txt | head -n 1, מה head מקבלת?', 'In cat notes.txt | head -n 1, what does head get?'), plain: true,
        options: [T('את הפלט של cat', 'The output of cat'), T('את השם notes.txt', 'The name notes.txt'), T('כלום, היא מחכה למקלדת', 'Nothing, it waits for the keyboard'), T('את הפקודה cat עצמה', 'The cat command itself')],
        why: [null, T('head מקבלת טקסט, לא שם של קובץ.', 'head gets text, not a file name.'), T('הצינור מחובר במקום המקלדת.', 'The pipe is plugged in instead of the keyboard.'), T('עוברות רק השורות שהפקודה הדפיסה.', 'Only the lines the command printed go through.')] },
      { type: 'tiles', prompt: T('ספרו בעזרת צינור כמה שורות WARN יש ב־logs/app.log', 'Count the WARN lines in logs/app.log using a pipe'), answer: 'grep WARN logs/app.log | wc -l', tiles: ['grep', 'WARN', 'logs/app.log', '|', 'wc', '-l', '>'] },
      { type: 'output', prompt: WHAT, cmd: 'cat fruits.txt | head -n 2', wrongCmds: ['tail -n 2 fruits.txt'], wrongText: ['banana', 'apple\napple'] },
      { type: 'terminal', prompt: T('הציגו את השורה הראשונה של notes.txt בעזרת cat וצינור', 'Show the first line of notes.txt using cat and a pipe'), hint: T('cat מוציאה את תוכן הקובץ, והצינור | מעביר אותו ל־head. עם ‎-n קובעים כמה שורות יישארו.', 'cat outputs the file, and the | pipe passes it to head. Use -n to set how many lines to keep.'),
        goal: (sh, log) => log.some(l => l.cmd.includes('|') && l.out.trim() === outputOf('head -n 1 notes.txt').trim()), solve: ['cat notes.txt | head -n 1'] },
    ] },
    { title: T('> ו־>>', '> and >>'), exercises: [
      { type: 'teach', cmd: '>', name: 'redirect', text: T('לכל פקודה יש שלושה ערוצים: stdin (קלט, ערוץ 0), ‏stdout (פלט רגיל, ערוץ 1) ו־stderr (שגיאות, ערוץ 2). ‏> שולחת את ה־stdout לקובץ במקום למסך. אם הקובץ קיים, התוכן הישן נמחק.', 'Every command has three channels: stdin (input, channel 0), stdout (normal output, channel 1) and stderr (errors, channel 2). > sends stdout to a file instead of the screen. If the file exists, the old content is replaced.'), demo: [['grep ERROR logs/app.log > errors.txt'], 'cat errors.txt'] },
      { type: 'teach', cmd: '>>', name: 'append', text: T('כמו >, אבל מוסיפה לסוף הקובץ בלי למחוק את מה שהיה.', 'Like >, but adds to the end of the file without erasing what was there.'), demo: [['echo one > list.txt', 'echo two >> list.txt'], 'cat list.txt'] },
      { type: 'output', prompt: T('מה תדפיס cat x.txt?', 'What will cat x.txt print?'), setup: ['echo a > x.txt', 'echo b > x.txt'], cmd: 'cat x.txt', wrongText: ['a\nb', 'a', 'b\na'] },
      { type: 'sentence', prompt: READ, text: T('הסימן ___ מוסיף לסוף הקובץ בלי למחוק את מה שהיה בו.', 'The ___ sign adds to the end of a file without erasing what was there.'), options: ['>>', '>', '|'], answer: '>>' },
      { type: 'output', prompt: T('מה תדפיס cat y.txt?', 'What will cat y.txt print?'), setup: ['echo a > y.txt', 'echo b >> y.txt'], cmd: 'cat y.txt', wrongText: ['b', 'a', 'b\na'] },
      { type: 'fill', prompt: T('השלימו כדי להוסיף שורה בלי למחוק את מה שיש (בקובץ ‎notes.txt)', 'Fill in to add a line without erasing what is there (in notes.txt)'), before: 'echo milk ', after: ' notes.txt', options: ['>>', '>', '|', '<'], answer: '>>' },
      { type: 'terminal', prompt: T('שמרו את שורות ה־ERROR מ־logs/app.log בקובץ errors.txt', 'Save the ERROR lines of logs/app.log into errors.txt'), hint: T('מחפשים את המילה עם grep, ובסוף הפקודה הסימן > שולח את התוצאה לקובץ החדש.', 'Search for the word with grep, and at the end of the command the > symbol sends the result to the new file.'),
        goal: sh => fileIs(sh, '/home/user/errors.txt', outputOf('grep ERROR logs/app.log')), solve: ['grep ERROR logs/app.log > errors.txt'] },
    ] },
    { title: T('שגיאות ו־/dev/null', 'Errors and /dev/null'), exercises: [
      { type: 'teach', cmd: '2>', name: 'errors', text: T('הודעות שגיאה עוברות בערוץ נפרד, stderr, שהמספר שלו 2. לכן ‎2> שולחת רק אותן לקובץ, ו־‎2>&1 מצרפת אותן ל־stdout.', 'Error messages travel on a separate channel, stderr, whose number is 2. So 2> sends only them to a file, and 2>&1 joins them to stdout.'), demo: [['cat nothing.txt 2> err.txt'], 'cat err.txt'] },
      { type: 'teach', cmd: '/dev/null', name: 'the void', text: T('קובץ מיוחד שבולע כל מה ששולחים אליו. עם ‎2> /dev/null‎ רק השגיאות נשלחות אליו ונעלמות, והפלט הרגיל עדיין מגיע למסך. בדוגמה, nothing.txt לא קיים: השגיאה עליו נבלעת, והתוכן של notes.txt מודפס.', 'A special file that swallows whatever is sent to it. With 2> /dev/null only the errors go there and vanish, and the normal output still reaches the screen. In the example, nothing.txt does not exist: the error about it is swallowed, and the contents of notes.txt are printed.'), demo: [[], 'cat notes.txt nothing.txt 2> /dev/null'] },
      { type: 'output', prompt: T('הקובץ nothing.txt לא קיים. מה תדפיס הפקודה?', 'The file nothing.txt does not exist. What will this print?'), cmd: 'cat nothing.txt', wrongText: ['', 'nothing.txt', 'cat: nothing.txt: Permission denied'] },
      { type: 'sentence', prompt: READ, text: T('כדי לשלוח לקובץ רק את הודעות השגיאה כותבים ___ ואחריו את שם הקובץ.', 'To send only the error messages to a file, type ___ and then the file name.'), options: ['2>', '>', '|'], answer: '2>' },
      { type: 'output', prompt: T('הקובץ notes.txt קיים, והקובץ nothing.txt לא. מה תדפיס הפקודה?', 'notes.txt exists and nothing.txt does not. What will this print?'), cmd: 'cat notes.txt nothing.txt 2> /dev/null', wrongCmds: ['cat notes.txt nothing.txt'], wrongText: [''] },
      { type: 'match', prompt: T('התאימו כל סימן למה שהוא עושה', 'Match each symbol to what it does'), pairs: [['|', T('מעבירה לפקודה הבאה', 'passes to the next command')], ['>', T('כותבת קובץ מחדש', 'writes a file from scratch')], ['>>', T('מוסיפה לסוף הקובץ', 'adds to the end of a file')], ['2>', T('שולחת שגיאות לקובץ', 'sends errors to a file')]] },
      { type: 'choice', prompt: T('איך מריצים cat על קובץ שאולי לא קיים, בלי לראות שגיאה?', 'How do you run cat on a file that may not exist, without seeing an error?'), options: ['cat file.txt 2> /dev/null', 'cat file.txt > /dev/null', 'cat file.txt | /dev/null', 'cat /dev/null file.txt'], answer: 'cat file.txt 2> /dev/null',
        why: { 'cat file.txt > /dev/null': T('> משתיקה את הפלט הרגיל, והשגיאה עדיין תופיע.', '> silences the normal output, and the error still shows.'), 'cat file.txt | /dev/null': T('/dev/null היא קובץ, לא פקודה, אז אי אפשר להעביר אליה בצינור.', '/dev/null is a file, not a command, so you cannot pipe into it.'), 'cat /dev/null file.txt': T('זה רק מוסיף את /dev/null הריק למה שנקרא.', 'This just adds the empty /dev/null to what is read.') } },
    ] },
    { title: T('צינורות ארוכים', 'Longer pipes'), exercises: [
      { type: 'output', prompt: WHAT, cmd: 'grep haifa people.csv | wc -l', wrongCmds: ['grep -c eilat people.csv', 'wc -l people.csv'] },
      { type: 'sentence', prompt: READ, text: T('בשורה grep ERROR app.log | wc -l, הפקודה ___ סופרת את השורות.', 'In grep ERROR app.log | wc -l, the ___ command counts the lines.'), options: ['wc', 'grep', 'cat'], answer: 'wc' },
      { type: 'tiles', prompt: T('הציגו את 2 שורות ה־ERROR האחרונות ב־logs/app.log', 'Show the last 2 ERROR lines in logs/app.log'), answer: 'grep ERROR logs/app.log | tail -n 2', tiles: ['grep', 'ERROR', 'logs/app.log', '|', 'tail', '-n', '2', 'head'] },
      { type: 'output', prompt: WHAT, cmd: 'grep INFO logs/app.log | tail -n 1', wrongCmds: ['grep INFO logs/app.log | head -n 1', 'grep ERROR logs/app.log | tail -n 1'] },
      { type: 'choice', prompt: T('מה עושה grep ERROR logs/app.log > errors.txt?', 'What does grep ERROR logs/app.log > errors.txt do?'), plain: true,
        options: [T('שומרת את שורות ה־ERROR בקובץ, בלי להדפיס למסך', 'Saves the ERROR lines into a file, printing nothing on screen'), T('מדפיסה את השורות וגם שומרת אותן', 'Prints the lines and also saves them'), T('מחפשת ERROR בתוך errors.txt', 'Searches for ERROR inside errors.txt'), T('מוסיפה את השורות לסוף errors.txt', 'Adds the lines to the end of errors.txt')],
        why: [null, T('> לוקחת את הפלט מהמסך. כדי לקבל את שניהם יש tee.', '> takes the output away from the screen. To get both there is tee.'), T('errors.txt הוא היעד, לא המקור.', 'errors.txt is the destination, not the source.'), T('את זה עושה >>. הסימן > כותב מחדש.', 'That is what >> does. > writes from scratch.')] },
      { type: 'fill', prompt: T('השלימו כדי להעביר את הפלט ל־wc (בקובץ ‎fruits.txt)', 'Fill in to pass the output to wc (in fruits.txt)'), before: 'cat fruits.txt ', after: ' wc -l', options: ['|', '>', '>>', '2>'], answer: '|' },
      { type: 'terminal', ask: T('כמה אנשים?', 'How many people?'), prompt: T('ספרו כמה אנשים גרים ב־haifa, עם grep וצינור (בקובץ ‎people.csv)', 'Count how many people live in haifa, with grep and a pipe (in people.csv)'), hint: T('grep מוצאת את השורות של העיר, והצינור | מעביר אותן ל־wc. האפשרות ‎-l סופרת שורות.', 'grep finds the lines with the city, and the | pipe passes them to wc. The -l option counts lines.'),
        goal: (sh, log) => log.some(l => l.cmd.includes('|') && l.out.trim() === outputOf('grep -c haifa people.csv').trim()), solve: ['grep haifa people.csv | wc -l'] },
    ] },
  ],
  boss: { title: CHALLENGE, text: T('בנו דוח שגיאות מהלוג, צעד אחר צעד.', 'Build an error report from the log, step by step.'), exercises: [
    { type: 'terminal', prompt: T('שמרו בקובץ report.txt כל שורה מ־logs/app.log שאינה INFO', 'Save every line of logs/app.log that is not INFO into report.txt'), hint: T('האפשרות ‎-v של grep מציגה רק שורות שהמילה לא מופיעה בהן. בסוף הפקודה הסימן > שומר את התוצאה בקובץ.', 'The -v option of grep shows only the lines without the word. At the end of the command, the > symbol saves the result to the file.'),
      goal: sh => fileIs(sh, '/home/user/report.txt', outputOf('grep -v INFO logs/app.log')), solve: ['grep -v INFO logs/app.log > report.txt'] },
    { type: 'terminal', prompt: T('הוסיפו לסוף report.txt שורה שכתוב בה done', 'Add a line that says done to the end of report.txt'), setup: ['grep -v INFO logs/app.log > report.txt'], hint: T('echo עם הסימן >> מוסיפה שורה לסוף הקובץ, בלי למחוק את מה שכבר כתוב בו.', 'echo with the >> symbol adds a line to the end of the file, without erasing what is already there.'),
      goal: sh => fileIs(sh, '/home/user/report.txt', outputOf('grep -v INFO logs/app.log') + 'done\n'), solve: ['echo done >> report.txt'] },
    { type: 'terminal', ask: T('כמה שורות יש?', 'How many lines?'), prompt: T('ספרו בעזרת צינור כמה שורות יש ב־report.txt', 'Count the lines in report.txt with a pipe'), setup: ['grep -v INFO logs/app.log > report.txt', 'echo done >> report.txt'], hint: T('cat מוציאה את תוכן הקובץ, והצינור | מעביר אותו ל־wc עם ‎-l, שסופרת שורות.', 'cat outputs the file, and the | pipe passes it to wc with -l, which counts lines.'),
      goal: (sh, log) => log.some(l => l.cmd.includes('|') && l.out.trim() === outputOf('wc -l < report.txt', ['grep -v INFO logs/app.log > report.txt', 'echo done >> report.txt']).trim()), solve: ['cat report.txt | wc -l'] },
  ] },
};

const UNIT_6 = {
  section: 1, unit: 6, exams: ['L103.2', 'E013.2', 'C1.5'], title: T('ממיינים, סופרים, חותכים', 'Sort, count, cut'), subtitle: T('הופכים טקסט לנתונים', 'Turning text into data'), color: 'blue', fixture: homeFixture,
  lessons: [
    { title: T('sort', 'sort'), exercises: [
      { type: 'teach', cmd: 'sort', name: 'sort', text: T('ממיינת שורות לפי סדר האלפבית.', 'Sorts lines into alphabetical order.'), demo: [[], 'sort fruits.txt'] },
      { type: 'output', prompt: WHAT, cmd: 'sort people.csv', wrongCmds: ['cat people.csv', 'sort -r people.csv'] },
      { type: 'sentence', prompt: READ, text: T('הפקודה ___ מסדרת שורות לפי סדר האלפבית.', 'The ___ command puts lines in alphabetical order.'), options: ['sort', 'uniq', 'cut'], answer: 'sort' },
      { type: 'teach', cmd: 'sort -r', name: 'reverse', text: T('ממיינת בסדר הפוך, מהסוף להתחלה.', 'Sorts in reverse order, from the end to the start.'), demo: [[], 'sort -r fruits.txt'] },
      { type: 'teach', cmd: 'sort -n', name: 'numeric', fixture: sizesFixture, text: T('ממיינת לפי הערך של המספר, כך ש־9 בא לפני 10. בלי ‎-n, ‏10 בא לפני 9, כמו באלפבית.', 'Sorts by the value of the number, so 9 comes before 10. Without -n, 10 comes before 9, like in the alphabet.'), demo: [[], 'sort -n sizes.txt'] },
      { type: 'choice', prompt: T('איך ממיינים מספרים לפי הערך שלהם?', 'How do you sort numbers by their value?'), options: ['sort -n', 'sort -r', 'sort -c', 'sort -v'], answer: 'sort -n',
        why: { 'sort -r': T('‎-r רק הופכת את הסדר.', '-r only reverses the order.'), 'sort -c': T('‎-c בודקת אם הקובץ כבר ממוין.', '-c checks whether the file is already sorted.'), 'sort -v': T('ל־sort אין ‎-v.', 'sort has no -v.') } },
      { type: 'tiles', prompt: T('מיינו את fruits.txt בסדר הפוך', 'Sort fruits.txt in reverse'), answer: 'sort -r fruits.txt', tiles: ['sort', '-r', 'fruits.txt', '-n', 'uniq'] },
      { type: 'terminal', prompt: T('הציגו את people.csv ממוין', 'Show people.csv sorted'), hint: T('הפקודה sort מציגה שורות בסדר אלפביתי. נותנים לה את שם הקובץ.', 'The sort command shows lines in alphabetical order. Give it the file name.'), goal: (sh, log) => printed(log, 'sort people.csv'), solve: ['sort people.csv'] },
    ] },
    { title: T('uniq', 'uniq'), exercises: [
      { type: 'teach', cmd: 'uniq', name: 'unique', text: T('מוחקת שורות כפולות שבאות אחת אחרי השנייה. לכן קודם ממיינים.', 'Removes duplicate lines that come one after another. That is why you sort first.'), demo: [[], 'sort fruits.txt | uniq'] },
      { type: 'teach', cmd: 'uniq -c', name: 'count', text: T('סופרת כמה פעמים כל שורה מופיעה.', 'Counts how many times each line appears.'), demo: [[], 'sort fruits.txt | uniq -c'] },
      { type: 'output', prompt: WHAT, cmd: 'sort fruits.txt | uniq', wrongCmds: ['uniq fruits.txt', 'sort fruits.txt'] },
      { type: 'sentence', prompt: READ, text: T('uniq מוחקת רק כפילויות צמודות, ולכן קודם מריצים ___.', 'uniq only removes duplicates that sit next to each other, so you run ___ first.'), options: ['sort', 'cut', 'tr'], answer: 'sort' },
      { type: 'choice', prompt: T('למה מריצים sort לפני uniq?', 'Why run sort before uniq?'), plain: true,
        options: [T('כי uniq מאחדת רק כפילויות שצמודות זו לזו', 'Because uniq only merges duplicates that sit next to each other'), T('כי uniq לא עובדת על קבצים', 'Because uniq does not work on files'), T('כי sort מוחקת כפילויות', 'Because sort removes duplicates'), T('זה לא משנה, הסדר לא חשוב', 'It does not matter, the order is not important')],
        why: [null, T('uniq עובדת גם על קבצים, היא פשוט לא רואה כפילויות רחוקות.', 'uniq works on files too, it just misses duplicates that are far apart.'), T('sort רק מסדרת. הכפילויות נשארות.', 'sort only orders. The duplicates stay.'), T('בלי sort, כפילויות רחוקות יישארו.', 'Without sort, far-apart duplicates stay.')] },
      { type: 'tiles', prompt: T('ספרו כמה פעמים מופיע כל פרי (בקובץ ‎fruits.txt)', 'Count how many times each fruit appears (in fruits.txt)'), answer: 'sort fruits.txt | uniq -c', tiles: ['sort', 'fruits.txt', '|', 'uniq', '-c', 'wc'] },
      { type: 'terminal', prompt: T('הציגו כל פרי פעם אחת בלבד (בקובץ ‎fruits.txt)', 'Show each fruit only once (in fruits.txt)'), hint: T('sort ואז uniq, עם צינור', 'sort, then uniq, with a pipe'), goal: (sh, log) => printed(log, 'sort fruits.txt | uniq'), solve: ['sort fruits.txt | uniq'] },
    ] },
    { title: T('cut', 'cut'), exercises: [
      { type: 'teach', cmd: 'cut', name: 'cut', text: T('חותכת עמודה מכל שורה. ‎-d קובע מה מפריד בין העמודות, ‎-f איזו עמודה לקחת.', 'Cuts a column out of each line. -d sets what separates the columns, -f which column to take.'), demo: [[], 'cut -d , -f 1 people.csv'] },
      { type: 'output', prompt: WHAT, cmd: 'cut -d , -f 2 people.csv', wrongCmds: ['cut -d , -f 1 people.csv', 'cut -d , -f 3 people.csv'] },
      { type: 'sentence', prompt: READ, text: T('ב־cut, האפשרות ___ קובעת איזו עמודה לקחת.', 'In cut, the ___ option sets which column to take.'), options: ['-f', '-d', '-c'], answer: '-f' },
      { type: 'fill', prompt: T('השלימו כדי לקחת את עמודת הגיל, השלישית (בקובץ ‎people.csv)', 'Fill in to take the age column, the third one (in people.csv)'), before: 'cut -d , -f ', after: ' people.csv', options: ['3', '2', '1', 'c'], answer: '3' },
      { type: 'choice', prompt: T('ב־people.csv העמודות מופרדות בפסיק. מה ידפיס רק את השמות?', 'In people.csv the columns are separated by commas. What prints only the names?'), options: ['cut -d , -f 1 people.csv', 'cut -f 1 people.csv', 'cut -d , -f name people.csv', 'head -n 1 people.csv'], answer: 'cut -d , -f 1 people.csv',
        why: { 'cut -f 1 people.csv': T('בלי ‎-d , הפקודה מחפשת טאבים ומדפיסה שורות שלמות.', 'Without -d , it looks for tabs and prints whole lines.'), 'cut -d , -f name people.csv': T('‎-f מקבלת מספר עמודה, לא שם.', '-f takes a column number, not a name.'), 'head -n 1 people.csv': T('head נותנת שורה, לא עמודה.', 'head gives a row, not a column.') } },
      { type: 'tiles', prompt: T('הציגו רק את עמודת הערים (בקובץ ‎people.csv)', 'Show only the cities column (in people.csv)'), answer: 'cut -d , -f 2 people.csv', tiles: ['cut', '-d', ',', '-f', '2', 'people.csv', 'sort', '1'] },
      { type: 'terminal', prompt: T('הציגו רק את עמודת הגיל מ־people.csv', 'Show only the age column from people.csv'), hint: T('ב־cut, דגל אחד קובע שהמפריד הוא פסיק, ודגל שני בוחר מספר עמודה. הגיל נמצא בעמודה השלישית.', 'In cut, one flag sets the separator to a comma, and a second flag picks a column number. The age is in the third column.'), goal: (sh, log) => printed(log, 'cut -d , -f 3 people.csv'), solve: ['cut -d , -f 3 people.csv'] },
    ] },
    { title: T('tr ושילובים', 'tr and combos'), exercises: [
      { type: 'teach', cmd: 'tr', name: 'translate', text: T('מחליפה תווים. tr a-z A-Z הופכת אותיות קטנות לגדולות. היא קוראת רק מצינור.', 'Replaces characters. tr a-z A-Z turns lowercase into uppercase. It only reads from a pipe.'), demo: [[], 'cat notes.txt | tr a-z A-Z'] },
      { type: 'output', prompt: WHAT, cmd: 'echo hello | tr a-z A-Z', wrongText: ['hello', 'Hello', 'HELLO\nhello'] },
      { type: 'sentence', prompt: READ, text: T('הפקודה ___ מחליפה תווים, למשל אותיות קטנות בגדולות.', 'The ___ command replaces characters, for example lowercase with uppercase.'), options: ['tr', 'cut', 'sort'], answer: 'tr' },
      { type: 'output', prompt: WHAT, cmd: 'cut -d , -f 2 people.csv | sort | uniq -c', wrongCmds: ['cut -d , -f 2 people.csv | uniq -c', 'cut -d , -f 2 people.csv | sort | uniq'] },
      { type: 'match', prompt: T('התאימו כל פקודה למה שהיא עושה', 'Match each command to what it does'), pairs: [['sort', T('מסדרת שורות', 'orders lines')], ['uniq', T('מאחדת כפילויות צמודות', 'merges neighbouring duplicates')], ['cut', T('לוקחת עמודה', 'takes a column')], ['tr', T('מחליפה תווים', 'replaces characters')]] },
      { type: 'tiles', prompt: T('הדפיסו את notes.txt באותיות גדולות', 'Print notes.txt in capital letters'), answer: 'cat notes.txt | tr a-z A-Z', tiles: ['cat', 'notes.txt', '|', 'tr', 'a-z', 'A-Z', 'sort'] },
      { type: 'terminal', prompt: T('גלו כמה פעמים מופיע כל פרי, עם sort ו־uniq -c (בקובץ ‎fruits.txt)', 'Find how many times each fruit appears, with sort and uniq -c (in fruits.txt)'), hint: T('קודם ממיינים עם sort, כי uniq מזהה כפילויות רק בשורות סמוכות. אחר כך הצינור | מעביר ל־uniq עם ‎-c, שסופרת.', 'First sort the file, because uniq only spots duplicates on adjacent lines. Then the | pipe passes it to uniq with -c, which counts.'), goal: (sh, log) => printed(log, 'sort fruits.txt | uniq -c'), solve: ['sort fruits.txt | uniq -c'] },
    ] },
  ],
  boss: { title: CHALLENGE, text: T('בלשי נתונים: מה אפשר ללמוד מ־people.csv ומהלוג?', 'Data detective: what can you learn from people.csv and the log?'), exercises: [
    { type: 'terminal', prompt: T('הציגו רק את השמות מ־people.csv, ממוינים', 'Show only the names from people.csv, sorted'), hint: T('ב־cut, האפשרות ‎-d קובעת שהמפריד הוא פסיק, ו־‎-f בוחרת את העמודה הראשונה. את התוצאה מעבירים בצינור ל־sort.', 'In cut, -d sets the comma as the separator and -f picks the first column. Then pipe the result to sort.'), goal: (sh, log) => printed(log, 'cut -d , -f 1 people.csv | sort'), solve: ['cut -d , -f 1 people.csv | sort'] },
    { type: 'terminal', peek: true, prompt: T('בכל שורה ב־logs/app.log המילה השנייה היא סוג ההודעה: INFO, ERROR או WARN.\nהדפיסו כמה שורות יש מכל סוג.', 'In every line of logs/app.log the second word is the message kind: INFO, ERROR or WARN.\nPrint how many lines there are of each kind.'),
      hint: T('צינור של שלושה שלבים: cut -d " " -f 2 לוקחת את המילה השנייה, sort מסדרת, ו־uniq -c סופרת כל סוג.', 'A pipe of three steps: cut -d " " -f 2 takes the second word, sort orders them, and uniq -c counts each kind.'),
      goal: (sh, log) => printed(log, 'cut -d " " -f 2 logs/app.log | sort | uniq -c'), solve: ['cut -d " " -f 2 logs/app.log | sort | uniq -c'] },
    { type: 'terminal', prompt: T('הדפיסו את 2 השורות האחרונות של logs/app.log, באותיות גדולות', 'Print the last 2 lines of logs/app.log in capital letters'), hint: T('tail ואז tr, עם צינור', 'tail, then tr, with a pipe'), goal: (sh, log) => printed(log, 'tail -n 2 logs/app.log | tr a-z A-Z'), solve: ['tail -n 2 logs/app.log | tr a-z A-Z'] },
  ] },
};
