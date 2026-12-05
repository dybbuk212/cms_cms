import {guideSlugs} from './guide-slugs.mjs';
/*
 AJOUTER UN ARTICLE
 1. Copier content/articles/_template.fr.html (et .ar.html) en content/articles/<slug>.fr.html / .ar.html
 2. Ajouter une entrée ci-dessous (status:'draft' tant que le docteur n'a pas relu)
 3. Quand le docteur a relu : status:'published', reviewedAt:'AAAA-MM-JJ', sources:[{name,url}]
 4. npm run build && npm run seo:check
 Règles vérifiées au build : voir scripts/build-content.mjs (validateEntries).
*/
const guide = (key, o) => ({kind: 'article', source: 'guide', key, slug: guideSlugs[key], status: 'published', published: undefined, updated: undefined, reviewedAt: null, sources: [], langs: ['fr', 'ar'], ...o});

export const entries = [
  guide('acne', {related: ['cicatrices-acne', 'preparer-rendez-vous-dermatologue'],
    fr: {category: 'Acné', description: 'Acné, rosacée, marques : ce que permet la consultation de dermatologie à Tanger, ce qu’il faut apporter et les soins à discuter.'},
    ar: {category: 'حب الشباب', description: 'حب الشباب والوردية وآثارهما: ما تتيحه استشارة طب الجلد في طنجة مع الدكتور ياسر الشعيبي، وما ينبغي إحضاره إلى الموعد.'}}),
  guide('cheveux', {related: ['preparer-rendez-vous-dermatologue'],
    fr: {category: 'Cheveux', description: 'Chute diffuse, par plaques, pellicules : les situations où consulter un dermatologue à Tanger et comment la cause est recherchée.'},
    ar: {category: 'الشعر', description: 'تساقط الشعر المنتشر أو بالبقع والقشرة: متى تستشيرون طبيب الجلد بطنجة، وكيف يُبحث عن السبب خلال الفحص.'}}),
  guide('taches', {related: ['protection-solaire', 'grains-de-beaute'],
    fr: {category: 'Pigmentation', description: 'Mélasma, vitiligo et autres troubles de la pigmentation : pourquoi le diagnostic précède tout traitement, chez le dermatologue à Tanger.'},
    ar: {category: 'التصبغ', description: 'الكلف والبهاق وسائر اضطرابات التصبغ: لماذا يسبق التشخيصُ أي علاج، مع الدكتور ياسر الشعيبي طبيب الجلد بطنجة.'}}),
  guide('soleil', {related: ['taches-pigmentaires', 'grains-de-beaute'],
    fr: {category: 'Prévention', description: 'Soleil et peau : repères pour comprendre les situations où le soleil intervient et adapter votre protection avec votre dermatologue à Tanger.'},
    ar: {category: 'الوقاية', description: 'الشمس والبشرة: معالم لفهم الحالات التي تتدخل فيها الشمس وكيفية تكييف الوقاية مع طبيب الجلد بطنجة.'}}),
  guide('cicatrices', {related: ['acne-adulte', 'preparer-rendez-vous-dermatologue'],
    fr: {category: 'Peau', description: 'Cicatrices d’acné ou après un geste dermatologique : ce qu’on peut attendre d’un traitement et comment en discuter avec votre dermatologue.'},
    ar: {category: 'الجلد', description: 'ندوب حب الشباب أو ما بعد التدخل الجلدي: ما يمكن انتظاره من العلاج وكيف تناقشونه مع طبيب الجلد بطنجة.'}}),
  guide('rendez-vous', {related: ['acne-adulte', 'chute-de-cheveux'],
    fr: {category: 'Consultation', description: 'Comment préparer votre rendez-vous chez le dermatologue à Tanger : ordonnances, produits utilisés, questions à poser et contact du secrétariat.'},
    ar: {category: 'الاستشارة', description: 'كيف تستعدون لموعدكم عند طبيب الجلد بطنجة: الوصفات والمنتجات المستعملة والأسئلة المطروحة ورقم السكرتارية.'}}),

  // ---- Nouveaux articles (calendrier 3 mois du guide). Le texte vit dans content/articles/. ----
  {kind: 'article', slug: 'grains-de-beaute', status: 'draft', published: undefined, updated: undefined, reviewedAt: null, sources: [], langs: ['fr', 'ar'], related: ['taches-pigmentaires', 'protection-solaire'],
   fr: {title: 'Grains de beauté : quels changements surveiller ?', category: 'Dermoscopie', description: 'Règle ABCDE, signes qui doivent faire consulter et déroulement de l’examen par dermoscopie chez le dermatologue à Tanger.'},
   ar: {title: 'الشامات: ما التغيرات التي ينبغي مراقبتها؟', category: 'المنظار الجلدي', description: 'قاعدة ABCDE والعلامات التي تستدعي الاستشارة وسير الفحص بالمنظار الجلدي عند طبيب الجلد بطنجة.'}},

  // ---- Pages de l'ancien site (19 URL). Textes dans content/pages/. Titres <= 60 caractères, descriptions 70-160. ----
  ...[
    ['docteur', 'ProfilePage',
      {title: 'Votre dermatologue à Tanger', description: 'Présentation du Dr Yassir Chaibi, dermatologue à Tanger : domaines de consultation, langues parlées, adresse et horaires du cabinet.'},
      {title: 'طبيب الجلد بطنجة', description: 'تعريف بالدكتور ياسر الشعيبي، طبيب الأمراض الجلدية بطنجة: مجالات الاستشارة واللغات وعنوان العيادة وأوقات العمل.'}],
    ['contact', 'ContactPage',
      {title: 'Contact et horaires du cabinet', description: 'Adresse, téléphone, WhatsApp et horaires du cabinet du Dr Yassir Chaibi, dermatologue au 39 avenue Prince Moulay Abdellah, Tanger.'},
      {title: 'الاتصال وأوقات العمل', description: 'عنوان وهاتف وواتساب وأوقات عمل عيادة الدكتور ياسر الشعيبي، طبيب الجلد في 39 شارع الأمير مولاي عبد الله بطنجة.'}],
    ['dermatologie-medicale-tanger', 'MedicalWebPage',
      {title: 'Dermatologie médicale à Tanger', description: 'Acné, eczéma, psoriasis, cheveux, taches, grains de beauté : consultation de dermatologie médicale chez le Dr Yassir Chaibi à Tanger.'},
      {title: 'طب الجلد بطنجة', description: 'حب الشباب والإكزيما والصدفية والشعر والبقع والشامات: استشارة في طب الجلد عند الدكتور ياسر الشعيبي بطنجة.'}],
    ['chirurgie-dermatologique-tanger', 'MedicalWebPage',
      {title: 'Chirurgie dermatologique à Tanger', description: 'Exérèse de lésions cutanées et prélèvements : la chirurgie dermatologique commence par une consultation chez le Dr Yassir Chaibi, à Tanger.'},
      {title: 'الجراحة الجلدية بطنجة', description: 'استئصال الآفات الجلدية وأخذ العينات: تبدأ الجراحة الجلدية باستشارة عند الدكتور ياسر الشعيبي، طبيب الجلد بطنجة.'}],
    ['medecine-esthetique-tanger', 'MedicalWebPage',
      {title: 'Médecine esthétique à Tanger', description: 'Médecine esthétique à Tanger : consultation, examen de la peau et explications avant tout acte, au cabinet du Dr Yassir Chaibi.'},
      {title: 'الطب التجميلي بطنجة', description: 'الطب التجميلي بطنجة: استشارة وفحص للبشرة وشرح قبل أي إجراء، في عيادة الدكتور ياسر الشعيبي طبيب الجلد.'}]
  ].map(([slug, schemaType, fr, ar]) => ({kind: 'page', slug, langs: ['fr', 'ar'], schemaType, status: 'published', published: undefined, updated: undefined, reviewedAt: null, sources: [], related: [], fr, ar}))
];
