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

  // ---- Pages de l'ancien site à reprendre (19 URL). Passer en 'published' une fois le texte copié dans content/pages/. ----
  ...[
    ['docteur', ['fr'], 'ProfilePage'],
    ['contact', ['fr', 'ar'], 'ContactPage'],
    ['dermatologie-medicale-tanger', ['fr', 'ar'], 'MedicalWebPage'],
    ['chirurgie-dermatologique-tanger', ['fr', 'ar'], 'MedicalWebPage'],
    ['medecine-esthetique-tanger', ['fr', 'ar'], 'MedicalWebPage']
  ].map(([slug, langs, schemaType]) => ({kind: 'page', slug, langs, schemaType, status: 'draft', published: undefined, updated: undefined, reviewedAt: null, sources: [], related: [], fr: {title: '', description: ''}, ar: {title: '', description: ''}}))
];
