const fs=require('fs');
const p='web-app/src/data/maps/maps.json';
const maps=JSON.parse(fs.readFileSync(p,'utf8'));
const add=[];
const base={level:'A1',dialect:'Latinoamérica (España: c/z = ث)',track:'survival'};
function mk(id,order,titleEs,titleAr,summary,details,examples,trap,tip,practice,keyPoints,recall,quiz){
  return {id,order,...base,title:{es:titleEs,ar:titleAr},rule:{summary_ar:summary,details_ar:details},examples,
    learner_trap:trap,quick_tip_ar:tip,practice_sentence:practice.review?undefined:undefined};
}
add.push({
  id:'map_a1_001',order:46,level:'A1',track:'survival',dialect:'Latinoamérica (España: c/z = ث)',
  title:{es:'el / la — gender & articles',ar:'أدوات التعريف والجنس: el / la'},
  rule:{summary_ar:'كل اسم إسباني مذكّر (el) أو مؤنّث (la)، والأداة تطابق الاسم.',
    details_ar:'القاعدة: الأسماء المنتهية بـ -o غالبًا مذكّرة (el libro)، والمنتهية بـ -a غالبًا مؤنّثة (la casa). · الاستثناءات: احفظ el problema، la mano، el día، la foto. · أمريكا اللاتينية / إسبانيا: القاعدة نفسها، والفرق في النطق: في إسبانيا تُلفظ c/z مثل «ث»، وفي أمريكا اللاتينية مثل «س».'},
  examples:[
    {es:'el libro',ar:'الكتاب',tag:'مذكّر'},
    {es:'la casa',ar:'البيت',tag:'مؤنّث'},
    {es:'el problema',ar:'المشكلة',tag:'استثناء'},
    {es:'la mano',ar:'اليد',tag:'استثناء'}],
  learner_trap:{wrong:'la problema',correct:'el problema',note_ar:'«problema» اسم يوناني الأصل، لذا هو مذكّر رغم انتهائه بـ -a.'},
  quick_tip_ar:'انظر إلى النهاية: -o ← el، -a ← la، ثم احفظ الاستثناءات: el problema، la mano، el día.',
  practice_sentence:{es:'El problema está en la casa.',ar:'المشكلة في البيت.',focus_words:['el','la','problema']},
  review:{key_points_ar:['الأسماء في الإسبانية مذكّرة أو مؤنّثة','el للمذكّر و la للمؤنّث','احفظ الاستثناءات: el problema، la mano، el día'],
    recall_items:['el libro','la casa','el problema','la mano','el día']},
  quiz:[
    {type:'mcq',question_ar:'أي أداة تناسب «libro»؟',options:['el','la','los'],answer:'el',explanation_ar:'«libro» اسم مذكّر مفرد، لذا نستخدم el.'},
    {type:'mcq',question_ar:'أي أداة تناسب «mano»؟',options:['el','la','las'],answer:'la',explanation_ar:'«mano» مؤنّثة رغم انتهائها بـ -o، فنقول la mano.'},
    {type:'trap_fix',question_ar:'صحّح: «la problema»',error:'la problema',correct:'el problema',explanation_ar:'«problema» مذكّر، والصحيح el problema.'},
    {type:'trap_fix',question_ar:'صحّح: «el casa»',error:'el casa',correct:'la casa',explanation_ar:'«casa» مؤنّثة، والصحيح la casa.'},
    {type:'speaking',prompt_es:'El problema está en la casa.',min_score:80,explanation_ar:'ركّز على el / la ونطق «problema».'}]
});
add.push({
  id:'map_a1_002',order:47,level:'A1',track:'survival',dialect:'Latinoamérica (España: c/z = ث)',
  title:{es:'ser vs estar (basics)',ar:'ser مقابل estar: الأساسيات'},
  rule:{summary_ar:'ser للهوية والصفات الثابتة، و estar للحالة والمكان.',
    details_ar:'ser: للتعريف بالنفس والأصل والصفة الثابتة: Soy Ahmed، Eres amable. · estar: للحالة المؤقتة والمكان: Estoy cansado، Estoy en casa. · السؤال: ¿Cómo estás? عن الحالة، و¿Cómo eres? عن الصفة. في إسبانيا يُقال «vale» بمعنى «ok»، وفي أمريكا اللاتينية «ok / está bien».'},
  examples:[
    {es:'Soy Ahmed.',ar:'أنا أحمد.',tag:'هوية'},
    {es:'Estoy bien.',ar:'أنا بخير.',tag:'حالة'},
    {es:'Estoy en casa.',ar:'أنا في البيت.',tag:'مكان'},
    {es:'Eres muy amable.',ar:'أنت لطيف جدًا.',tag:'صفة'}],
  learner_trap:{wrong:'Soy en casa.',correct:'Estoy en casa.',note_ar:'المكان يُعبّر عنه بـ estar لا بـ ser.'},
  quick_tip_ar:'ser = من أنا؟ (ثابت) · estar = كيف أنا وأين؟ (مؤقّت).',
  practice_sentence:{es:'Estoy cansado hoy, pero soy optimista.',ar:'أنا متعب اليوم، لكني متفائل.',focus_words:['estoy','soy']},
  review:{key_points_ar:['ser للهوية والصفات الثابتة','estar للمكان والحالة المؤقتة','لا تقل «Soy en casa» — الصحيح «Estoy en casa»'],
    recall_items:['soy','eres','estoy','está','en casa']},
  quiz:[
    {type:'mcq',question_ar:'أي فعل يناسب «___ en casa»؟',options:['Soy','Estoy','Es'],answer:'Estoy',explanation_ar:'المكان يُعبّر عنه بـ estar: Estoy en casa.'},
    {type:'mcq',question_ar:'أي جملة صحيحة للتعبير عن الحالة؟',options:['Soy cansado.','Estoy cansado.','Es cansado.'],answer:'Estoy cansado.',explanation_ar:'«cansado» حالة مؤقتة، لذا نستخدم estar.'},
    {type:'trap_fix',question_ar:'صحّح: «Soy en casa»',error:'Soy en casa',correct:'Estoy en casa',explanation_ar:'المكان مع estar: Estoy en casa.'},
    {type:'trap_fix',question_ar:'صحّح: «Estoy Ahmed»',error:'Estoy Ahmed',correct:'Soy Ahmed',explanation_ar:'التعريف بالنفس يحتاج ser: Soy Ahmed.'},
    {type:'speaking',prompt_es:'Estoy bien, gracias. ¿Y tú?',min_score:80,explanation_ar:'انطق «estoy» بوضوح ولا تقل «soy».'}]
});
add.push({
  id:'map_a1_003',order:48,level:'A1',track:'survival',dialect:'Latinoamérica (España: c/z = ث)',
  title:{es:'polite greetings & introductions',ar:'التحيات المهذّبة والتعريف بالنفس'},
  rule:{summary_ar:'تحيات اليوم تُطابق الجزء الثاني: buenos días، buenas tardes، buenas noches.',
    details_ar:'التحيات: buenos días صباحًا، buenas tardes بعد الظهر، buenas noches ليلًا وللوداع. · التعريف: Me llamo… للتعريف بالنفس، والردّ على التعريف Mucho gusto. · أمريكا اللاتينية / إسبانيا: تُستخدم ustedes للجمع في أمريكا اللاتينية، و vosotros في إسبانيا؛ كلتاهما مهذّبة.'},
  examples:[
    {es:'¡Hola! Buenos días.',ar:'مرحبًا! صباح الخير.',tag:'تحية'},
    {es:'Buenas tardes, ¿cómo está usted?',ar:'مساء الخير، كيف حالك؟',tag:'رسمية'},
    {es:'Me llamo Sara. Mucho gusto.',ar:'اسمي سارة. تشرفنا.',tag:'تعريف'},
    {es:'Buenas noches, hasta luego.',ar:'ليلة سعيدة، إلى اللقاء.',tag:'وداع'}],
  learner_trap:{wrong:'Buenos noches.',correct:'Buenas noches.',note_ar:'«noches» مؤنّثة، لذا نقول «Buenas» لا «Buenos».'},
  quick_tip_ar:'días مذكّر ← buenos؛ tardes و noches مؤنّثتان ← buenas.',
  practice_sentence:{es:'¡Buenas tardes! Me llamo Faisal, mucho gusto.',ar:'مساء الخير! اسمي فيصل، تشرفنا.',focus_words:['buenas','tardes','me','llamo']},
  review:{key_points_ar:['Buenos días / Buenas tardes / Buenas noches','Me llamo… للتعريف بالنفس','Mucho gusto هي الردّ المهذّب على التعريف'],
    recall_items:['hola','buenos días','buenas tardes','me llamo','mucho gusto']},
  quiz:[
    {type:'mcq',question_ar:'ماذا تقول في الليل؟',options:['Buenos días','Buenas tardes','Buenas noches'],answer:'Buenas noches',explanation_ar:'الليل = noches، وهي مؤنّثة فنقول Buenas noches.'},
    {type:'mcq',question_ar:'أي عبارة صحيحة للتعريف بنفسك؟',options:['Me llamo Ahmed.','Me llamas Ahmed.','Soy me Ahmed.'],answer:'Me llamo Ahmed.',explanation_ar:'«Me llamo» تعني اسمي.'},
    {type:'trap_fix',question_ar:'صحّح: «Buenos noches»',error:'Buenos noches',correct:'Buenas noches',explanation_ar:'«noches» مؤنّثة، والصحيح Buenas noches.'},
    {type:'trap_fix',question_ar:'صحّح: «Buenos tardes»',error:'Buenos tardes',correct:'Buenas tardes',explanation_ar:'«tardes» مؤنّثة، والصحيح Buenas tardes.'},
    {type:'speaking',prompt_es:'¡Hola! Me llamo Faisal. Mucho gusto.',min_score:80,explanation_ar:'ركّز على نطق «llamo» و«gusto».'}]
});
const ids=new Set(maps.map(m=>m.id));
for (const m of add){ if(!ids.has(m.id)) maps.push(m); }
fs.writeFileSync(p, JSON.stringify(maps,null,1));
console.log('maps now', maps.length, 'A1', maps.filter(m=>m.level==='A1').length);
