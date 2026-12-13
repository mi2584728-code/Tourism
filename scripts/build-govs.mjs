/* ==========================================================================
   build-govs.mjs — بيبني صفحة لكل محافظة من بيانات js/places.js.
   الصفحة فيها: صورة غلاف، نبذة مكتوبة بإيدنا، أهم ٦ معالم بصورهم،
   معلومات الوصول والتوقيت، وروابط للرحلات ولقايمة المعالم الكاملة.
   ========================================================================== */
import fs from 'node:fs';
import { bdiRanges } from './lib/bdi.mjs';

const raw = fs.readFileSync('data/places-build.json', 'utf8');
const PLACES = JSON.parse(raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1));

const GOVS = [
  {
    slug: 'cairo',
    name: 'القاهرة',
    hero: 'assets/heroes/wide/islamic.webp',
    title: 'القاهرة: ألف سنة من العمارة في شارع واحد',
    intro: 'القاهرة مش بس المتاحف. المدينة نفسها متحف مفتوح: شارع المعز بيجمع مدارس ومساجد وقصور من عصور مختلفة، والفسطاط فيها أقدم آثار إسلامية في مصر، وفي نفس المدينة كنائس قبطية قديمة وحارات ضيقة لسه ساكنة.',
    highlights: ['Q312342', 'Q201219', 'Q2422298', 'Q4164858', 'Q1277350', 'Q915413'],
    arrive: 'مطار القاهرة الدولي على بعد ٤٥ دقيقة للتحرير في الأوقات الهادية، وأطول في الزحمة. المترو بيوصلك لأغلب المناطق السياحية، والتطبيقات بتغطي الباقي.',
    when: 'الشتاء (نوفمبر–مارس) أحسن للمشي في الأماكن المفتوحة. الصيف حر، فخليك على الصبح بدري أو بعد العصر.',
    trips: ['trips.html#d3', 'trips.html#d5']
  },
  {
    slug: 'giza',
    name: 'الجيزة',
    hero: 'assets/heroes/wide/pyramids.webp',
    title: 'الجيزة: الأهرامات مش آخر الحكاية',
    intro: 'هضبة الجيزة فيها الأهرامات وأبو الهول، وعلى بعد نص ساعة فيه سقارة ودهشور: أول هرم حجري في التاريخ، وأول هرم كامل، وأهرامات فيها انحناءات وألوان لسه باينة. تقدر تزور التلات مناطق في يوم واحد لو بدأت بدري.',
    highlights: ['Q37200', 'Q130958', 'Q192134', 'Q685414', 'Q135332', 'Q6753132'],
    arrive: 'هضبة الأهرامات على ٤٥ دقيقة من وسط القاهرة، ومترو الجيزة بيوصلك لحد الجيزة، ومنها عربية قصيرة. سقارة ودهشور محتاجين عربية بتوصل في نفس اليوم.',
    when: 'من أكتوبر لأبريل الجو حلو للمشي في الهضبة. الصيف افتح بدري مع الفتحة، وخد مياه وقبعة.',
    trips: ['trips.html#d3', 'trips.html#d5']
  },
  {
    slug: 'alexandria',
    name: 'الإسكندرية',
    hero: 'assets/heroes/wide/alexandria.webp',
    title: 'الإسكندرية: مدينة على البحر من أكتر من ألفين سنة',
    intro: 'الإسكندرية مدينة ساحلية طويلة على البحر المتوسط، فيها آثار يونانية ورومانية جنب مباني حديثة. المكتبة الجديدة والقلعة وعمود السواري والمسرح الروماني كلهم في نفس المدينة، والكورنيش بيمشي مع الساحل.',
    highlights: ['Q501851', 'Q1938065', 'Q492487', 'Q12192976', 'Q2671839', 'Q1350295'],
    arrive: 'مطار برج العرب غرب المدينة، والقطار من القاهرة أسهل وأرخص. جوه المدينة الترام والميكروباصات، والتطبيقات بتغطي الباقي.',
    when: 'من مايو لأكتوبر البحر أحلى. الشتاء بارد وممطر بس المدينة هادية وأرخص.',
    trips: ['trips.html#d3', 'trips.html#d5']
  },
  {
    slug: 'luxor',
    name: 'الأقصر',
    hero: 'assets/heroes/wide/luxor.webp',
    title: 'الأقصر: أكبر متحف مفتوح في العالم',
    intro: 'الأقصر مدينة على ضفتين. البر الشرقي فيه الكرنك ومعبد الأقصر، والبر الغربي فيه المقابر والمعابد الجنائزية. الفرق بينهم مش جغرافي بس: كل ضفة بتحكي جانب مختلف من مصر القديمة.',
    highlights: ['Q522862', 'Q319841', 'Q133423', 'Q373909', 'Q750209', 'Q311581'],
    arrive: 'مطار الأقصر الدولي قريب من المدينة، والقطار من القاهرة بياخد ليلة. التنقل بين الضفتين بمعدية أو عربية على الكوبري.',
    when: 'من أكتوبر لأبريل الجو معقول للمشي في المقابر والمعابد. الصيف شديد الحر، فابدأ يومك مع الفجر.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'aswan',
    name: 'أسوان',
    hero: 'assets/heroes/wide/aswan.webp',
    title: 'أسوان: النيل هنا أهدى',
    intro: 'أسوان غير عن باقي مصر. النيل عريض، والبيوت النوبية ملوّنة، والجزيرات في وسط المياه. من هنا تروح أبو سمبل ومعبد فيلة، وفي نفس الوقت تقدر تقعد على النيل من غير خطة.',
    highlights: ['Q134140', 'Q1503673', 'Q735438', 'Q1476222', 'Q1626365', 'Q2152707'],
    arrive: 'مطار أسوان الدولي، أو قطار من الأقصر (حوالي ٣ ساعات). أبو سمبل رحلة يوم كامل بتبدأ الفجر.',
    when: 'نوفمبر–فبراير أحسن جو. الصيف حر جدًا في الصعيد، وأبو سمبل بيبقى أصعب في عز الحر.',
    trips: ['trips.html#d7']
  },
  {
    slug: 'red-sea',
    name: 'البحر الأحمر',
    hero: 'assets/heroes/wide/red-sea.webp',
    title: 'البحر الأحمر: شعاب قريبة من الشط',
    intro: 'البحر الأحمر مش بس شرم والغردقة. الشعاب بتبدأ قريب من الشط، وفيها محميات وجزر وشعاب مشهورة عالميًا في الغوص. على نفس الساحل فيه أديرة قديمة في الصحرا الشرقية.',
    highlights: ['Q335216', 'Q2538716', 'Q2088356', 'Q488773', 'Q310751', 'Q28419476'],
    arrive: 'مطارات الغردقة ومرسى علم وشرم. التنقل بين المدن على الساحل بالعربية أو الباصات.',
    when: 'الغوص حلو طول السنة. الشتاء أهدى وأرخص، والصيف مناسب للعيلة والبحر.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'sinai',
    name: 'سيناء',
    govs: ['جنوب سيناء', 'شمال سيناء'],
    eyebrow: 'جنوب سيناء وشمال سيناء',
    hero: 'assets/heroes/wide/sinai.webp',
    title: 'سيناء: جبل وبحر في نفس الرحلة',
    intro: 'سيناء حاجتين في مكان واحد: جبال فيها دير سانت كاترين ومسارات مشي قديمة، وساحل على البحر الأحمر فيه شعاب رأس محمد. اللي بيحب الهدوء والمشي بيلاقي هنا الاتنين، والمسافة بينهم مش كبيرة.',
    highlights: ['Q185362', 'Q1028367', 'Q933219', 'Q1462523', 'Q20400305', 'Q9285798'],
    arrive: 'مطار شرم الشيخ بيغطي جنوب سيناء، ومنه ساعات لدهب ونويبع. ومن القاهرة في باصات لشرم بتمر على نفق أحمد حمدي.',
    when: 'من أكتوبر لأبريل الجو مناسب للجبال والمشي. البحر حلو طول السنة، والصيف موسم الغطس.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'fayoum',
    name: 'الفيوم',
    hero: 'assets/heroes/wide/fayoum.webp',
    title: 'الفيوم: منخفض فيه مية وتاريخ',
    intro: 'الفيوم منخفض بعيد عن زحمة القاهرة، فيه بحيرة قارون وآثار من عصور مصرية قديمة ويونانية ورومانية. الحياة فيه ماشية على الزراعة والصيد، والمدينة نفسها هادية.',
    highlights: ['Q11944146', 'Q56924', 'Q688720', 'Q657455', 'Q1399125', 'Q7303115'],
    arrive: 'الفيوم على ساعتين من القاهرة بالعربية، وفي مواصلات من الجيزة. جوه المحافظة التنقل بالعربية أو التوك توك.',
    when: 'من أكتوبر لأبريل الجو لطيف. الصيف حر، والربيع حلو للطيور والمشي.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'matrouh',
    name: 'مطروح',
    hero: 'assets/heroes/wide/siwa.webp',
    title: 'مطروح: سيوة والبحر في محافظة واحدة',
    intro: 'مطروح ساحلها طويل على البحر المتوسط، وفي نفس المحافظة واحة سيوة في قلب الصحرا. الساحل رملة بيضا ومية فيروزي، وسيوة عالم تاني: بساتين نخيل وآثار قديمة وبحيرات ملح.',
    highlights: ['Q12218198', 'Q14209830', 'Q12218163', 'Q4843911', 'Q12238614', 'Q14207392'],
    arrive: 'مطار مرسى مطروح بيوصل للساحل، وسيوة ليها مطار صغير. الطريق من القاهرة لمطروح ساحلي طويل، وسيوة أبعد جوّه الصحرا.',
    when: 'الصيف (يونيو–سبتمبر) موسم الساحل. سيوة أحسن من أكتوبر لأبريل لأن الحرارة أقل.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'new-valley',
    name: 'الوادي الجديد',
    hero: 'assets/heroes/wide/desert.webp',
    title: 'الوادي الجديد: واحات وصحرا مفتوحة',
    intro: 'الوادي الجديد أكبر محافظات مصر مساحة وأقلها زحمة. فيه واحات الخارجة والداخلة والفرافرة، ومعبد هيبس، ومحمية الصحراء البيضاء اللي تكويناتها الطباشيرية بتبان زي جبل تلج.',
    highlights: ['Q4115642', 'Q12244492', 'Q2556953', 'Q1015386', 'Q647638', 'Q14300376'],
    arrive: 'الطريق من أسيوط أو المنيا للخارجة طويل بس مستقيم، وفي مطار صغير للخارجة. التنقل بين الواحات بالعربية.',
    when: 'من أكتوبر لأبريل، والليل في الصحرا بارد. الصيف حرارته عالية جدًا.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'minya',
    name: 'المنيا',
    hero: 'assets/heroes/wide/minya.webp',
    title: 'المنيا: عاصمة أخناتون ومقابر منقورة في الجبل',
    intro: 'المنيا فيها حاجة مش موجودة في مكان تاني بنفس الشكل: تل العمارنة، المدينة اللي بناها أخناتون لما نقل عاصمته بعيد عن طيبة، ومقابر بني حسن المنقورة في الجبل على الضفة الشرقية. ومعاهم آثار يونانية ورومانية زي أوكسيرينخوس وأنتينوبوليس، ودير أبو فانا اللي لسه شغال لحد النهارده.',
    highlights: ['Q5736', 'Q817286', 'Q622640', 'Q124281', 'Q378253', 'Q11256333'],
    arrive: 'المنيا على الطريق الصحراوي الغربي جنوب القاهرة، وفي قطارات من القاهرة. تل العمارنة ومقابر بني حسن الاتنين على شريط واحد جنوب المدينة، فتقدر تعملهم في يوم واحد بعربية.',
    when: 'من أكتوبر لأبريل الجو معقول للمشي في الجبل. الصيف حر، والمقابر جوه الجبل بتبقى أبرد من برّا.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'sohag',
    name: 'سوهاج',
    hero: 'assets/heroes/wide/sohag.webp',
    title: 'سوهاج: أبيدوس، أقدس مكان في مصر القديمة',
    intro: 'أبيدوس في سوهاج مش مكان عادي. المصريين القدماء كانوا بيعتبروها مقر أوزيريس، وكانوا بيروحوها حج. معبد سيتي الأول فيها فيه قايمة الملوك منقوشة على الحيطة، وجنبه الأوزيريون اللي المية الأرضية بتغرق أرضه. وفي نفس المحافظة ديرين قبطيين قدام بعض: الأبيض والأحمر.',
    highlights: ['Q192268', 'Q2033435', 'Q202661', 'Q7304611', 'Q749187', 'Q61685729'],
    arrive: 'سوهاج على النيل في الصعيد، وفيها مطار وقطارات من القاهرة. أبيدوس قريبة من جرجا على الضفة الغربية، والديرين الأبيض والأحمر على الضفة الشرقية.',
    when: 'من أكتوبر لـمارس أحسن جو. الصيف حرارته عالية، فابدأ يومك بدري.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'qena',
    name: 'قنا',
    hero: 'assets/heroes/wide/qena.webp',
    title: 'قنا: دندرة، المعبد اللي سقفه لسه فيه لون',
    intro: 'معبد دندرة في قنا من أحسن المعابد المحفوظة في مصر. السقف فيه نقوش فلكية ووشوش وألوان لسه باينة، ومحمول على أعمدة بحتش. المحافظة فيها كمان قفط ونقادة وسومينو، وقصر الأمير يوسف كمال.',
    highlights: ['Q29019', 'Q935454', 'Q1479250', 'Q23952057', 'Q118640137', 'Q12204370'],
    arrive: 'قنا على النيل شمال الأقصر، ودندرة على الضفة التانية من النيل قصاد المدينة. القطار من القاهرة للأقصر بيعدّي على قنا، وأقرب مطار هو مطار الأقصر.',
    when: 'من أكتوبر لأبريل. المعبد مفتوح بالنهار، وبيبقى هادي في الصبح بدري.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'beheira',
    name: 'البحيرة',
    hero: 'assets/heroes/wide/beheira.webp',
    title: 'البحيرة: رشيد وأديرة وادي النطرون',
    intro: 'البحيرة بتجمع حاجتين مختلفين. رشيد على مصب النيل: مدينة فيها بيوت قديمة بطراز خاص ومسجد العباسي اللي مناره باين من بعيد. ووادي النطرون في الصحرا: أديرة قبطية قديمة لسه شغالة زي دير الأنبا مقار ودير البراموس. وفي المحافظة كمان مواقع من أقدم فترات الزراعة في مصر.',
    highlights: ['Q109255932', 'Q45108397', 'Q3320218', 'Q4120046', 'Q1885762', 'Q12242807'],
    arrive: 'دمنهور عاصمة المحافظة وعلى الطريق بين القاهرة والإسكندرية. رشيد على ساحل البحر المتوسط عند مصب النيل، ووادي النطرون على الطريق الصحراوي بين القاهرة والإسكندرية.',
    when: 'من نوفمبر لأبريل الجو حلو. الصيف حر ورطب على الساحل.',
    trips: ['trips.html#d3', 'trips.html#d5']
  },
  {
    slug: 'asyut',
    name: 'أسيوط',
    hero: 'assets/heroes/wide/asyut.webp',
    title: 'أسيوط: أديرة على الجبل ومعابد قبل الأهرامات',
    intro: 'أسيوط مدينة في وسط الصعيد، وفيها واحد من أقدم الأديرة في مصر. على الجبل الغربي فيه دير المحرق ودير درنكة، وعلى الضفة الشرقية مقابر مير اللي جدرانها لسه محتفظة برسوماتها. المدينة نفسها هادية، وأسعارها أرخص من الأقصر وأسوان.',
    highlights: ['Q2177194', 'Q690841', 'Q4809094', 'Q592644', 'Q29514123'],
    arrive: 'أسيوط على خط القطار الرئيسي بين القاهرة وأسوان، ومطار أسيوط بيستقبل رحلات داخلية. الأديرة على الجبل محتاجة عربية، والطرق مرصوفة.',
    when: 'من نوفمبر لـمارس الجو معتدل والمشي في المقابر والأديرة مريح. الصيف حر جدًا، فابدأ بدري.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'portsaid',
    name: 'بورسعيد',
    hero: 'assets/heroes/wide/portsaid.webp',
    title: 'بورسعيد: المدينة اللي اتولدت مع القناة',
    intro: 'بورسعيد مدينة على مدخل قناة السويس الشمالي، ومبانيها من زمن القناة لسه واقفة: مبنى هيئة القناة ببرجه، وفنارها القديم، وكنيسة سانت أوجيني. المدينة كلها على المية، فتقدر تمشي على الكورنيش وتشوف السفن بتعدي من جنبك.',
    highlights: ['Q3064168', 'Q12238561', 'Q111276688', 'Q65383052'],
    arrive: 'بورسعيد على ٣ ساعات بالقطار أو العربية من القاهرة. مفيش مطار مدني شغال، وأقرب مطار القاهرة. جوه المدينة التاكسي والميكروباص.',
    when: 'من أكتوبر لأبريل الجو حلو للمشي على الكورنيش. الصيف رطب، والربيع فيه هوا.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'ismailia',
    name: 'الإسماعيلية',
    hero: 'assets/heroes/wide/ismailia.webp',
    title: 'الإسماعيلية: القناة وهي بتعدي من وسط المدينة',
    intro: 'الإسماعيلية مدينة على ضفة قناة السويس، وفيها ترعة الإسماعيلية اللي بتشق المدينة لنصين. أشهر حاجة فيها كوبري الفردان، أطول كوبري سكة حديد دوار في العالم. المدينة خضرا وهادية، وفيها متحف صغير لآثار القناة والمنطقة.',
    highlights: ['Q610013', 'Q7655573', 'Q121316177', 'Q12238576', 'Q217156'],
    arrive: 'الإسماعيلية على ساعتين بالعربية أو القطار من القاهرة، وقريبة من بورسعيد والسويس. الكوبري في شمال المدينة على الطريق الدائري.',
    when: 'من نوفمبر لأبريل أحسن وقت للمشي على الكورنيش. الصيف رطب بس المدينة مليانة شجر.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'benisuef',
    name: 'بني سويف',
    hero: 'assets/heroes/wide/benisuef.webp',
    title: 'بني سويف: أول هرم حقيقي في التاريخ',
    intro: 'بني سويف فيها هرم ميدوم، اللي بنى عليه المهندس القديم أول شكل هرم كامل بعد ما جرّب الدرجات. وعلى بعد شوية إهناسيا، عاصمة قديمة فيها آثار من عصور مختلفة، ودير الأنبا صموئيل المعترف على حافة الصحرا.',
    highlights: ['Q13444093', 'Q249480', 'Q14207574', 'Q12188703', 'Q12238625'],
    arrive: 'بني سويف على ساعتين بالقطار أو العربية من القاهرة على الطريق الصحراوي الشرقي. هرم ميدوم في الصحرا، ومحتاج عربية توصل له.',
    when: 'من أكتوبر لأبريل الجو معقول للمشي في الصحرا. الصيف حر، فخد مياه وقبعة وابدأ بدري.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'damietta',
    name: 'دمياط',
    hero: 'assets/heroes/wide/damietta.webp',
    title: 'دمياط: مصب النيل وأقدم مساجد مصر',
    intro: 'دمياط مدينة على مصب فرع النيل الدمياطي، وفيها جامع عمرو بن العاص اللي بيتقال إنه من أقدم مساجد مصر، ومسجد البحر اللي واقف على حافة النيل. على ١٥ دقيقة منها رأس البر، نقطة التقاء النيل بالبحر المتوسط.',
    highlights: ['Q7294653', 'Q112189213', 'Q1948948', 'Q12204205', 'Q12242781'],
    arrive: 'دمياط على ٣ ساعات بالعربية من القاهرة، وفيها محطة قطار. رأس البر على ١٥ دقيقة من المدينة.',
    when: 'من مايو لأكتوبر رأس البر في أحسن حال. الشتاء هادي ورخيص بس البحر بارد.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'sharqia',
    name: 'الشرقية',
    hero: 'assets/heroes/wide/sharqia.webp',
    title: 'الشرقية: عواصم مصر القديمة في أرض واحدة',
    intro: 'الشرقية فيها أكتر من مدينة ملكية من عصور قديمة. صان الحجر (تانيس) فيها مقابر ملكية وحجارة منقوشة لسه واقفة، وتل بسطة كانت مركز عبادة القطط، وأواريس كانت عاصمة الهكسوس. كلها على مسافة قريبة من بعضها في شرق الدلتا.',
    highlights: ['Q210598', 'Q603841', 'Q309282', 'Q937930', 'Q2097405'],
    arrive: 'الزقازيق عاصمة المحافظة وعلى خط القطار من القاهرة (ساعتين تقريبًا). المواقع الأثرية في القرى حواليها، ومحتاجة عربية أو تاكسي يوم كامل.',
    when: 'من نوفمبر لأبريل الجو حلو للمشي في المواقع المفتوحة. الصيف حر، والمواقع مفيش فيها ظل.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'dakahlia',
    name: 'الدقهلية',
    hero: 'assets/heroes/wide/dakahlia.webp',
    title: 'الدقهلية: مندس ودير دميانة على أرض الدلتا',
    intro: 'الدقهلية محافظة دلتا خضرا، وفيها تل الربع (مندس القديمة) اللي كان مركز عبادة الكبش المقدس، ودير القديسة دميانة اللي لسه بيستقبل حجاج كل سنة. المنصورة نفسها مدينة على النيل فيها كورنيش وكوبري طويل.',
    highlights: ['Q1427162', 'Q6770600', 'Q12211819', 'Q2562082', 'Q3853303'],
    arrive: 'المنصورة على ساعتين بالقطار من القاهرة. تل الربع ودير دميانة في المراكز، ومحتاجين عربية.',
    when: 'من نوفمبر لأبريل أحسن وقت للتنقل. الصيف رطب في الدلتا.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'kafrelsheikh',
    name: 'كفر الشيخ',
    hero: 'assets/heroes/wide/kafrelsheikh.webp',
    title: 'كفر الشيخ: بوتو وسخا ومدينة دسوق',
    intro: 'كفر الشيخ محافظة على البحر المتوسط في شمال الدلتا، وفيها مدينة بوتو اللي كانت عاصمة مصر القديمة قبل توحيد القطرين، وسخا اللي فيها آثار من العصور القبطية والإسلامية. دسوق مدينة على النيل فيها مسجد سيدي إبراهيم الدسوقي اللي بيستقبل زوار طول السنة.',
    highlights: ['Q739278', 'Q1068140', 'Q12242819', 'Q4119537'],
    arrive: 'كفر الشيخ على ٣ ساعات بالعربية من القاهرة، وفيها محطة قطار. دسوق وفوه في شمال المحافظة، وبوتو (تل الفراعين) في الصحرا غربها.',
    when: 'من نوفمبر لأبريل الجو حلو. الصيف رطب على الساحل، وبوتو مكشوفة للشمس.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'gharbia',
    name: 'الغربية',
    hero: 'assets/heroes/wide/gharbia.webp',
    title: 'الغربية: طنطا والمحلة ومدن قديمة على النيل',
    intro: 'الغربية محافظة دلتا وسط البلد، وفيها طنطا بمسجد السيد أحمد البدوي اللي بيستقبل مولد كبير كل سنة، والمحلة الكبرى اللي مشهورة بمصانع الغزل. على أطراف المحافظة مدن قديمة زي سمنود اللي كانت عاصمة في العصور القديمة.',
    highlights: ['Q4117456', 'Q12204284', 'Q1243772'],
    arrive: 'طنطا على ساعة ونص بالقطار من القاهرة، والمحلة الكبرى قريبة منها. المحافظة كلها على خط القطار الرئيسي.',
    when: 'الشتاء أنسب للمشي في المدن. المولد النبوي وأعياد الأولياء بيجيبوا زحمة كبيرة، ولو عايز هدوء ابعد عن المواسم.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'qalyubia',
    name: 'القليوبية',
    hero: 'assets/heroes/wide/qalyubia.webp',
    title: 'القليوبية: القناطر الخيرية على فرع رشيد',
    intro: 'القليوبية محافظة صغيرة على شمال القاهرة، وأشهر حاجة فيها القناطر الخيرية: تحفة هندسية من عهد محمد علي لسه شغالة، حواليها حدائق وممشى على النيل. وفيها كمان أتريب، مدينة قديمة كانت مركز عبادة في العصور المصرية.',
    highlights: ['Q7266461', 'Q12233065'],
    arrive: 'القناطر الخيرية على ٣٠ دقيقة بالعربية من شمال القاهرة، وفيها محطة قطار. مناسبة كخروجة يوم واحد.',
    when: 'من أكتوبر لأبريل الجو حلو للمشي في الحدائق. الصيف حر، والحدائق مزدحمة في الأعياد.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'menoufia',
    name: 'المنوفية',
    hero: 'assets/heroes/wide/menoufia.webp',
    title: 'المنوفية: دنشواي وقناطر النيل',
    intro: 'المنوفية محافظة دلتا خضرا، وفيها دنشواي اللي اسمها مرتبط بحادثة مشهورة في تاريخ مصر الحديث، ومتحف صغير بيحكي الحكاية. وفيها كمان قناطر محمد علي على فرع رشيد ومسجد سيدي شبل الأسود.',
    highlights: ['Q12204338', 'Q2404564'],
    arrive: 'شبين الكوم عاصمة المحافظة على ساعة من القاهرة بالعربية أو القطار. دنشواي وكوم أبو بلو في المراكز ومحتاجين عربية.',
    when: 'من نوفمبر لأبريل أحسن وقت للتنقل بين القرى. الصيف رطب في الدلتا.',
    trips: ['trips.html#d3']
  },
  {
    slug: 'suez',
    name: 'السويس',
    hero: 'assets/heroes/wide/suez.webp',
    title: 'السويس: القناة وهي بتفصل قارتين',
    intro: 'السويس مدينة على الطرف الشمالي لخليج السويس، ومنها القناة بتدخل البحر الأحمر. تقدر تقف على الكورنيش وتشوف السفن وهي بتعدي، وفيها متحف السويس القومي اللي بيحكي تاريخ المدينة والقناة. شرق المدينة جبل عتاقة اللي بيطل على القناة من فوق.',
    highlights: ['Q20415697', 'Q899'],
    arrive: 'السويس على ساعة ونص بالعربية من القاهرة عن طريق نفق أحمد حمدي، وفيها محطة قطار. عيون موسى على ٤٠ دقيقة جنوب المدينة.',
    when: 'من أكتوبر لأبريل الجو معتدل. الصيف حر جدًا، والمدينة مكشوفة للشمس.',
    trips: ['trips.html#d3'],
    story: {
      title: 'قناة السويس في ٦ سطور',
      lines: [
        'القناة ممر مائي اصطناعي طوله ١٩٣٫٣ كم، بيربط البحر المتوسط بالبحر الأحمر، وأغلب أجزائه مزدوج المرور.',
        'الفكرة بدأت سنة ١٧٩٨ مع الحملة الفرنسية، والامتياز اتمنح سنة ١٨٥٤.',
        'الحفر خد ١٠ سنين (' + bdiRanges('١٨٥٩–١٨٦٩') + ')، وشارك فيه حوالي مليون عامل مصري.',
        'الافتتاح كان سنة ١٨٦٩ في عهد الخديوي إسماعيل.',
        'التأميم في يوليو ١٩٥٦، وبعده إغلاق بعد ١٩٦٧ لأكتر من ٨ سنين لحد إعادة الافتتاح في يونيو ١٩٧٥.',
        'قناة السويس الجديدة اتفتحت ٦ أغسطس ٢٠١٥، وبيعدي منها بين ٨٪ و١٢٪ من التجارة العالمية.'
      ],
      source: { label: 'ويكيبيديا العربية — قناة السويس', url: 'https://ar.wikipedia.org/wiki/قناة_السويس' },
      date: 'مراجعة ديسمبر ٢٠٢٦'
    }
  }
];

const header = fs.readFileSync('index.html', 'utf8');
const siteHeader = header.slice(header.indexOf('<header class="site-head"'), header.indexOf('</header>') + 9);
const siteFooter = header.slice(header.indexOf('<footer class="site-foot"'), header.indexOf('</footer>') + 9);

function findPlace(id) {
  return PLACES.find(function (p) { return p.id === id && p.photo; }) || null;
}

// أرقام عربية-هندية زي باقي الموقع.
function arabicNumber(n) {
  return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
}

function card(place) {
  return '<a class="gov-card" href="../' + place.page + '">'
    + '<img src="../' + place.photo + '" alt="' + place.ar + '" loading="lazy" decoding="async" width="480" height="320">'
    + '<span class="gov-card-name">' + place.ar + '</span>'
    + '<span class="gov-card-type">' + (place.types || []).join(' · ') + '</span>'
    + '</a>';
}

/* صيغ العدد بالعربي: ١ مفرد، ٢ مثنى، ٣-١٠ جمع، ١١+ تمييز مفرد منصوب. */
const NUM_WORD = { 3: 'ثلاثة', 4: 'أربعة', 5: 'خمسة', 6: 'ستة', 7: 'سبعة', 8: 'ثمانية', 9: 'تسعة', 10: 'عشرة' };

function heading(n) {
  if (n === 1) { return 'مكان واحد تبدأ بيه'; }
  if (n === 2) { return 'مكانين تبدأ بيهم'; }
  if (n <= 10) { return NUM_WORD[n] + ' أماكن تبدأ بيها'; }
  return arabicNumber(n) + ' مكان تبدأ بيهم';
}

function countLine(n, govName) {
  if (n === 1) { return 'في ' + govName + ' معلم واحد موثق على الموقع.'; }
  if (n === 2) { return 'في ' + govName + ' معلمان موثقان على الموقع بالكامل.'; }
  if (n <= 10) { return 'في ' + govName + ' ' + NUM_WORD[n] + ' معالم موثقة على الموقع بالكامل.'; }
  return 'في ' + govName + ' ' + arabicNumber(n) + ' معلمًا موثقًا على الموقع بالكامل.';
}

function shortCount(n) {
  if (n === 1) { return 'معلم واحد'; }
  if (n === 2) { return 'معلمان'; }
  if (n <= 10) { return NUM_WORD[n] + ' معالم'; }
  return arabicNumber(n) + ' معلمًا';
}

let made = 0;
GOVS.forEach(function (gov) {
  const names = gov.govs || [gov.name];
  const all = PLACES.filter(function (p) { return names.indexOf(p.gov) !== -1; });
  const placesGov = names[0];
  const picked = gov.highlights.map(findPlace).filter(Boolean).slice(0, 6);
  /* معالم أقل شهرة في نفس المحافظة (٧٣٩): اللي مش في «أهم اللي تشوفه»،
     بس عندها صورة، عشان الزائر يلاقي حاجة تانية غير المشهور. */
  const others = all
    .filter(function (place) { return picked.indexOf(place) === -1 && place.photo && !place.lowTourism; })
    .sort(function (a, b) { return a.ar.localeCompare(b.ar, 'ar'); })
    .slice(0, 10);

  const tripLinks = gov.trips.map(function (href, i) {
    return '<a class="btn btn-line dark" href="' + href + '">' + (i === 0 ? 'شوف رحلة جاهزة' : 'رحلة تانية') + '</a>';
  }).join('\n      ');

  const html = '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n'
    + '  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + '  <title>' + gov.title + ' · مصر ٣٦٠</title>\n'
    + '  <meta name="description" content="' + gov.intro.slice(0, 150) + '">\n'
    + '  <link rel="icon" href="../assets/icons/icon-192.png">\n'
    + '  <link rel="preload" as="font" type="font/woff2" href="../assets/fonts/subset/Amiri-700-arabic.woff2" crossorigin>\n'
    + '  <link rel="stylesheet" href="../css/fonts.css">\n'
    + '  <link rel="stylesheet" href="../css/site.min.css">\n'
    + '  <link rel="stylesheet" href="../css/trips.css">\n'
    + '  <link rel="stylesheet" href="../css/gov.css">\n'
    + '</head>\n<body>\n<a class="skip-link" href="#main">تخطَّ إلى المحتوى الأساسي</a>\n\n'
    + siteHeader.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
    + '<section class="trip-hero">\n'
    + '  <img src="../' + gov.hero + '" alt="' + gov.name + '" width="1600" height="1067">\n'
    + '  <div class="wrap">\n'
    + '    <p class="eyebrow">' + (gov.eyebrow || ('محافظة ' + gov.name)) + '</p>\n'
    + '    <h1>' + gov.title + '</h1>\n'
    + '    <p>' + gov.intro + '</p>\n'
    + '  </div>\n</section>\n\n'
    + '<main class="wrap trip-wrap">\n'
    + '  <section>\n'
    + '    <div class="trip-doc-head"><p class="kicker">أهم اللي تشوفه</p><h2>' + heading(picked.length) + '</h2></div>\n'
    + '    <div class="gov-grid">\n      ' + picked.map(card).join('\n      ') + '\n    </div>\n'
    + '    <p class="check-count">' + countLine(all.length, gov.name) + ' <a href="../places.html?gov=' + encodeURIComponent(placesGov) + '">شوف القايمة كلها</a>.</p>\n'
    + (others.length
      ? '    <div class="gov-others">\n'
        + '      <h3>معالم أقل شهرة في ' + gov.name + '</h3>\n'
        + '      <div class="gov-chips">' + others.map(function (place) {
            return '<a href="../place/' + place.id + '.html">' + place.ar + '</a>';
          }).join('') + '</div>\n'
        + '    </div>\n'
      : '')
    + '  </section>\n\n'
    + (gov.story ? '  <section class="gov-story">\n'
      + '    <p class="kicker">حكاية</p>\n'
      + '    <h2>' + gov.story.title + '</h2>\n'
      + '    <ol>' + gov.story.lines.map(function (line) { return '<li>' + line + '</li>'; }).join('') + '</ol>\n'
      + '    <p class="story-src">المصدر: <a href="' + gov.story.source.url + '" target="_blank" rel="noopener">' + gov.story.source.label + '</a> · ' + gov.story.date + '</p>\n'
      + '  </section>\n\n' : '')
    + '  <section class="gov-info">\n'
    + '    <div><h3>إزاي توصل</h3><p>' + gov.arrive + '</p></div>\n'
    + '    <div><h3>امتى تروح</h3><p>' + gov.when + '</p></div>\n'
    + '  </section>\n\n'
    + '  <div class="trip-actions">\n      ' + tripLinks + '\n      <a class="btn btn-line dark" href="../places.html?gov=' + encodeURIComponent(placesGov) + '">كل معالم ' + gov.name + '</a>\n  </div>\n'
    + '  <section class="gov-links">\n'
    + '    <p class="kicker">محافظات تانية</p>\n'
    + '    <div class="gov-chips">' + GOVS.filter(function (g) { return g.slug !== gov.slug; })
          .map(function (g) { return '<a href="' + g.slug + '.html">' + g.name + '</a>'; }).join('') + '</div>\n'
    + '  </section>\n'
    + '</main>\n\n'
    + siteFooter.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
    + '<nav class="mobile-bar" aria-label="اختصارات">\n  <a class="primary" href="../trips.html#d3">ابنِ خطتك</a>\n  <a href="../places.html">كل المعالم</a>\n</nav>\n'
    + '<script>\n'
    + 'if (location.search.indexOf("plain=1") !== -1) { document.body.classList.add("plain-mode"); }\n'
    + '</script>\n'
    + '</body>\n</html>\n';

  fs.writeFileSync('gov/' + gov.slug + '.html', html);
  made++;
  console.log(gov.name, '→ gov/' + gov.slug + '.html', '· معالم:', all.length, '· مختار:', picked.length);
});
console.log('صفحات محافظات:', made);

// ---------- صفحة فهرس: كل المحافظات في مكان واحد ----------
/* إحصائيات كل محافظة (٧٣٨): قد إيه من معالمها عندها صورة ووصف، عشان شارة
   «بيانات ناقصة» تبقى محسوبة مش تخمين. */
function govStats(gov) {
  const names = gov.govs || [gov.name];
  const list = PLACES.filter(function (p) { return names.indexOf(p.gov) !== -1; });
  const withPhoto = list.filter(function (p) { return p.photo; }).length;
  const withDesc = list.filter(function (p) { return p.desc; }).length;
  return { total: list.length, withPhoto: withPhoto, withDesc: withDesc };
}

const indexCards = GOVS.slice()
  .sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); })
  .map(function (gov) {
    const stats = govStats(gov);
    /* شارة «صور ناقصة» لو أقل من ٨٠٪ من معالم المحافظة عندها صورة حرة —
       دي الفجوة الحقيقية في البيانات (الأوصاف موجودة في ٩٩٪ من المعالم). */
    const badge = stats.total && stats.withPhoto / stats.total < 0.8
      ? '<span class="gov-badge" title="معالم من غير صورة">صور ناقصة · ' +
        arabicNumber(stats.total - stats.withPhoto) + ' من ' + arabicNumber(stats.total) + '</span>'
      : '';
    return '<a class="gov-index-card" data-name="' + gov.name + '" href="' + gov.slug + '.html">'
      + '<img src="../assets/heroes/gov-card/' + gov.slug + '.webp" alt="' + gov.name + '" loading="lazy" decoding="async" width="480" height="320">'
      + '<span class="gov-index-body"><h2>' + gov.name + '</h2>'
      + '<span>' + shortCount(stats.total) + '</span>' + badge + '</span></a>';
  }).join('\n      ');

/* حروف الفهرس الأبجدي (٧٤٢) */
const letters = [...new Set(GOVS.map(function (gov) { return gov.name.charAt(0); }))].sort(function (a, b) {
  return a.localeCompare(b, 'ar');
});

const indexHtml = '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n'
  + '  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n'
  + '  <title>محافظات مصر · مصر ٣٦٠</title>\n'
  + '  <meta name="description" content="صفحة لكل محافظة مصرية فيها أهم المعالم بالصور، وإزاي توصل، وامتى تزور.">\n'
  + '  <link rel="icon" href="../assets/icons/icon-192.png">\n'
  + '  <link rel="preload" as="font" type="font/woff2" href="../assets/fonts/subset/Amiri-700-arabic.woff2" crossorigin>\n'
  + '  <link rel="stylesheet" href="../css/fonts.css">\n'
  + '  <link rel="stylesheet" href="../css/site.min.css">\n'
  + '  <link rel="stylesheet" href="../css/trips.css">\n'
  + '  <link rel="stylesheet" href="../css/gov.css">\n'
  + '</head>\n<body>\n<a class="skip-link" href="#main">تخطَّ إلى المحتوى الأساسي</a>\n\n'
  + siteHeader.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
  + '<section class="trip-hero">\n'
  + '  <img src="../assets/heroes/wide/karnak.webp" alt="معابد الكرنك" width="1600" height="1067">\n'
  + '  <div class="wrap">\n'
  + '    <p class="eyebrow">خريطة الوجهات</p>\n'
  + '    <h1>مصر مش محافظة واحدة.</h1>\n'
  + '    <p>من سينا لأسوان، ومن البحر المتوسط للوادي الجديد. كل محافظة ليها صفحة فيها أهم معالمها بالصور، وإزاي توصل، وامتى تزور. اختار اللي يناسبك وابدأ منها.</p>\n'
  + '  </div>\n</section>\n\n'
  + '<main class="wrap trip-wrap">\n  <section>\n'
  + '    <div class="gov-index-tools">\n'
  + '      <input type="search" id="govSearch" placeholder="دوّر على محافظة…" aria-label="بحث في المحافظات">\n'
  + '      <p class="gov-letters" aria-label="فهرس بالحروف">اختار بالحرف: '
  + letters.map(function (letter) { return '<button type="button" data-letter="' + letter + '">' + letter + '</button>'; }).join(' ')
  + '</p>\n    </div>\n'
  + '    <div class="gov-index-grid">\n      ' + indexCards + '\n    </div>\n'
  + '    <p class="gov-empty" id="govEmpty" hidden>مفيش محافظة بالاسم ده. جرّب حرف تاني أو ارجع لكل المحافظات.</p>\n'
  + '    <p class="check-count">بندّي تفاصيل أكتر لكل معلم على حدة في <a href="../places.html">قايمة المعالم</a>، ولو مش عارف تبدأ منين شوف <a href="../trips.html">الرحلات الجاهزة</a>.</p>\n'
  + '  </section>\n</main>\n\n'
  + siteFooter.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
  + '<nav class="mobile-bar" aria-label="اختصارات">\n  <a class="primary" href="../trips.html#d3">ابنِ خطتك</a>\n  <a href="../places.html">كل المعالم</a>\n</nav>\n'
  + '<script>\n'
  + '/* بحث وفهرس أبجدي في صفحة المحافظات (٧٤٢) */\n'
  + '(function () {\n'
  + '  const input = document.getElementById("govSearch");\n'
  + '  const cards = [...document.querySelectorAll(".gov-index-card")];\n'
  + '  const empty = document.getElementById("govEmpty");\n'
  + '  function apply(query) {\n'
  + '    const text = query.trim();\n'
  + '    let shown = 0;\n'
  + '    cards.forEach(function (card) {\n'
  + '      const ok = !text || (card.dataset.name || "").indexOf(text) !== -1;\n'
  + '      card.hidden = !ok;\n'
  + '      if (ok) { shown += 1; }\n'
  + '    });\n'
  + '    empty.hidden = shown > 0;\n'
  + '  }\n'
  + '  input.addEventListener("input", function () { apply(input.value); });\n'
  + '  document.querySelectorAll("[data-letter]").forEach(function (button) {\n'
  + '    button.addEventListener("click", function () {\n'
  + '      input.value = button.dataset.letter;\n'
  + '      apply(input.value);\n'
  + '      input.focus();\n'
  + '    });\n'
  + '  });\n'
  + '})();\n'
  + '</script>\n'
  + '<script>\n'
  + 'if (location.search.indexOf("plain=1") !== -1) { document.body.classList.add("plain-mode"); }\n'
  + '</script>\n'
  + '</body>\n</html>\n';

fs.writeFileSync('gov/index.html', indexHtml);
console.log('فهرس المحافظات → gov/index.html');
