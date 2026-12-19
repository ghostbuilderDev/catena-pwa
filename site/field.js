/* PEC 0.6 — Référentiel de simulation. Guide du caténairiste 2021 (G) et mode opératoire 2023 (M), pages PDF.
   Aucun calcul de topologie, aucune commande d'exploitation. */
'use strict';
const PECField = (() => {
  const AC = '25 kV alternatif',
    DC = '1 500 V continu',
    AT = '2 × 25 kV alternatif';
  const regimes = [DC, AC, AT];
  const roles = {
    limit: 'Encadrement',
    inter: 'Intermédiaire',
    local: 'Au poste',
    cv: 'Équipotentialité / continuité',
  };
  const circuits = { mono: 'Monorail · une file CRCT', both: 'Deux files CRCT confirmées' };
  const cvTypes = {
    pair: 'Deux perches longues',
    mass: 'Conducteur et masse · 1 500 V',
    short: 'Perches courtes · nacelle ou plateforme',
  };
  const types = {
    support: 'CLRS',
    rail: 'CLR',
    encadrement: 'CLR',
    volante: 'CV',
    self: 'CLR avec self',
    feeder: 'CLR feeder',
  };
  const targets = (v) =>
    typeof v === 'string'
      ? v
          .split(';')
          .map((x) => x.trim())
          .filter(Boolean)
      : [];
  const yesNo = { yes: 'Oui', no: 'Non' };
  const names = (p) => ['chef', ...new Set(p.points.map((q) => q.agent).filter(Boolean))];
  const text = (v, n = 120) => typeof v === 'string' && v.trim().length > 0 && v.length <= n;
  const num = (v, max = 100000) =>
    typeof v === 'string' && /^\d+([.]\d{1,3})?$/.test(v) && Number(v) > 0 && Number(v) <= max;
  const band = (p) => (p.regime === DC ? 'CB' : 'CH');
  const isCV = (q) => q.type === 'volante';
  const title = (q) =>
    [types[q.type], roles[q.job?.role], q.job?.self === 'yes' && q.type !== 'self' ? 'avec self' : '']
      .filter(Boolean)
      .join(' · ');
  const rankBack = (p, q) => new Set(p.points.filter((x) => x.pose >= q.pose).map((x) => x.pose)).size;
  function sample(p) {
    const study = {
      blue: 'CB école · A',
      staking: 'Piquetage fictif 01',
      local: 'Cas école 01',
      access: 'Accès simulé 01',
      notice: 'Notice école 01',
      night: 'no',
      third: 'no',
      overlap: 'no',
      successive: 'no',
      equipment: 'no',
      neutral: 'no',
      cut: 'no',
      other: 'no',
      induction: 'yes',
      gap: '420',
      arrivals: 'Entrée école',
      authority: 'Exploitant école',
      credentials: Object.fromEntries(names(p).map((k) => [k, k === 'chef' ? 'CH3' : 'CH1'])),
    };
    const points = p.points.map((q, i) => ({
      ...q,
      job: {
        role: isCV(q)
          ? 'cv'
          : i === 0 || q.type === 'encadrement' || q.type === 'feeder'
            ? 'limit'
            : q.type === 'rail'
              ? 'inter'
              : 'local',
        circuit: isCV(q) ? '' : 'both',
        crct: isCV(q) ? '' : 'V' + ((i % 2) + 1) + ' · files A et B',
        self: q.type === 'self' ? 'yes' : 'no',
        targets: i === 0 ? 'Entrée école' : 'Élément école ' + (i + 1),
        gear: 'Kit école ' + (i + 1),
        route: 'Fiche école ' + (i + 1),
        ...(isCV(q) ? { cv: 'pair', length: '1.5', first: 'Extrémité A', second: 'Extrémité B' } : {}),
      },
    }));
    return { regime: AC, study, points };
  }
  function issues(p) {
    const d = p.study || {},
      dc = p.regime === DC,
      out = [];
    const add = (msg, q) => out.push({ msg: (q ? 'N° ' + q.number + ' · ' : '') + msg, id: q?.id });
    if (!regimes.includes(p.regime)) add('Régime absent ou hors périmètre.');
    if (!p.points.length) add('Placer les repères sur le plan.');
    for (const k of ['blue', 'staking', 'local', 'access', 'notice', 'authority'])
      if (!text(d[k])) add('Documents, exploitant et références à compléter.');
    if (!text(d.arrivals, 400)) add('Recenser les arrivées possibles de courant.');
    for (const k of [
      'night',
      'third',
      'overlap',
      'successive',
      'induction',
      'equipment',
      'neutral',
      'cut',
      'other',
      ...(dc ? ['near'] : []),
    ])
      if (!['yes', 'no'].includes(d[k])) add('Préciser le contexte du scénario.');
    if (dc && !['1', '2', '3'].includes(d.groups))
      add('Nombre de groupes de traction à préciser ou cas hors périmètre.');
    if ((!dc || d.induction === 'yes') && (!num(d.gap) || +d.gap >= 1000))
      add('Espacement à revoir. La simulation ne traite pas la limite de 1 000 m ou au-delà.');
    for (const k of names(p)) {
      const t = d.credentials?.[k];
      if (!(k === 'chef' ? [band(p) + '3'] : [1, 2, 3].map((n) => band(p) + n)).includes(t))
        add('Titre simulé à revoir pour ' + (p.actors[k] || k) + '.');
      if (
        typeof d.authority === 'string' &&
        d.authority.trim().toLowerCase() === p.actors[k]?.trim().toLowerCase()
      )
        add('Séparer l’interlocuteur exploitant et les profils travaux.');
    }
    if (d.cut === 'yes' && !p.points.some((q) => isCV(q) && q.job?.cv === 'pair'))
      add(
        'Étude de continuité avec coupure · associer une CV à deux perches dans ce scénario ou faire examiner la configuration hors outil.',
      );
    const arrivals = targets(d.arrivals);
    if (!arrivals.length || arrivals.length > 40 || new Set(arrivals).size !== arrivals.length)
      add('Liste des arrivées vide, trop longue ou ambiguë.');
    for (const a of arrivals) {
      const links = p.points.filter(
        (q) => !isCV(q) && q.job?.role === 'limit' && targets(q.job.targets).includes(a),
      );
      if (!links.length) add('Arrivée sans encadrement associé · ' + a);
      else if (dc && d.near === 'yes' && links.length < 2)
        add('Doublement à documenter sur deux repères · ' + a);
    }
    const ranks = new Map();
    for (const q of p.points) {
      const j = q.job || {},
        cv = isCV(q),
        a = targets(j.targets);
      if (!q.agent || !text(q.location, 80)) add('Affectation ou lieu manquant.', q);
      if (ranks.has(q.pose) && ranks.get(q.pose) !== q.retrait)
        add('Un même rang de pose doit avoir un même rang de dépose dans cet exercice.', q);
      ranks.set(q.pose, q.retrait);
      if (
        !text(j.gear) ||
        !text(j.route) ||
        !text(j.targets, 400) ||
        !a.length ||
        a.length > 12 ||
        new Set(a).size !== a.length
      )
        add('Fiche à compléter · matériel, mode local et éléments de VAT distincts (1 à 12).', q);
      if (cv) {
        if (
          j.role !== 'cv' ||
          typeof j.cv !== 'string' ||
          !Object.hasOwn(cvTypes, j.cv) ||
          !text(j.first) ||
          !text(j.second) ||
          j.first.trim() === j.second.trim()
        )
          add('Préciser la variante et les deux extrémités de la CV dans l’ordre étudié.', q);
        if (j.cv === 'short' && d.equipment !== 'yes')
          add('CV courte · préciser la plateforme ou la nacelle dans l’étude.', q);
        if (j.cv === 'mass' && !dc) add('CV conducteur–masse hors scénario 1 500 V.', q);
        if (j.cv === 'pair' && !num(j.length, dc ? 2 : 3))
          add('Longueur de la CV à deux perches incompatible ou absente.', q);
        if (j.self !== 'no') add('Self incompatible avec la fiche CV.', q);
      } else {
        if (
          !['local', 'limit', 'inter'].includes(j.role) ||
          (q.type === 'encadrement' && j.role !== 'limit') ||
          (j.role === 'inter' && q.type === 'support')
        )
          add('Fonction du repère à préciser.', q);
        if (typeof j.circuit !== 'string' || !Object.hasOwn(circuits, j.circuit) || !text(j.crct))
          add('Identifier la file de retour CRCT. Aucun choix automatique.', q);
        if (
          !['yes', 'no'].includes(j.self) ||
          (dc && j.self === 'yes') ||
          (q.type === 'self' && j.self !== 'yes')
        )
          add('Self à revoir en fonction du régime et de la consigne locale.', q);
        if (dc && q.type !== 'feeder' && !['porteur', 'fil'].includes(j.contact))
          add('Préciser le type de caténaire et la prise prévue.', q);
      }
    }
    const ordered = [...ranks].sort((a, b) => a[0] - b[0]);
    if (ordered.some((r, i) => i && r[1] >= ordered[i - 1][1]))
      add('Rangs de dépose à inverser dans Organiser.');
    return [...new Map(out.map((x) => [x.msg, x])).values()];
  }
  function gates(s) {
    const d = s.plan.study,
      checks = [];
    const add = (id, label, ref, input = false) => checks.push({ id, label, ref, input });
    switch (s.phase) {
      case 'brief':
        add(
          'market',
          'Marché, consigne bleue et indice, piquetage, carnet si applicable, prescriptions locales et avis de travaux concordants.',
          'M 4–7 · G 17–19',
        );
        add(
          'inspect',
          'Inspection commune et analyse de risques réalisées dans le scénario. Accès, secours, zones de voisinage, circulations et surveillance étudiés.',
          'G 10–18 · M 4',
        );
        add(
          'people',
          'Désignation unique du chargé de travaux, titres, validité, restrictions et accès contrôlés sur pièces fictives.',
          'G 12–15',
        );
        if (d.overlap === 'yes')
          add('coord', 'Référence de coordination des zones par le gestionnaire', 'M 2', true);
        if (d.third === 'yes') add('coact', 'Document de coactivité fictif', 'M 18', true);
        add(
          'coverage',
          'Arrivées, réalimentations, postes de traction, masses, neutres, feeders et continuité examinés sur le schéma. Limites électriques incluses dans les protections circulation.',
          'G 17–22, 32, 59–60',
        );
        add(
          'plan',
          'Plan de prévention ou PPSPS, avenants diffusés, consignes de secours et moyens de communication identifiés.',
          'G 7–10, 17–18',
        );
        if (d.neutral === 'yes')
          add(
            'neutral',
            'Étude du neutre, VAT et liaisons prévues · références et repères',
            'G 32, 54–60, 68–75',
            true,
          );
        if (d.cut === 'yes')
          add(
            'cut',
            'Étude de continuité avant coupure ou raccordement · référence du shunt',
            'G 50–53, 60, 71–74',
            true,
          );
        if (d.equipment === 'yes')
          add(
            'machines',
            'Analyse des déplacements et liaisons engins, nacelles et structures',
            'G 42, 59, 67 · M 18',
            true,
          );
        if (d.other === 'yes')
          add(
            'special',
            'Étude spécifique · masse, portique, isolateur, voisinage ou autre cas',
            'G 44–57, 68–75',
            true,
          );
        if (s.plan.regime === AT)
          add(
            'negative',
            'Étude du feeder négatif comme alimentation et des autres arrivées',
            'G 58–60',
            true,
          );
        if (d.successive === 'yes')
          add('adjacent', 'Étude des chantiers successifs et protections complémentaires', 'G 60', true);
        add(
          'order',
          'Rangs, simultanéités, affectations, repli et moyen de communication revus avec chaque équipe.',
          'M 2–6 · G 20',
        );
        add('slot', 'Avis et créneau fictifs · dates et heures', 'M 7', true);
        break;
      case 'attest':
        add(
          'external',
          'Étape 1 externe documentée dans le scénario. Protections circulation, séparation de toutes les sources et protection contre la réalimentation.',
          'M 2, 8–9',
        );
        add(
          'match',
          'Notification B fictive complète et signée, remise au chargé de travaux. Même révision, mêmes voies, éléments, limites et créneau que la demande A.',
          'M 7–10, 14',
        );
        add('due', 'Échéance fictive de restitution · date et heure', 'M 9', true);
        break;
      case 'pose':
        if (d.neutral === 'yes')
          add(
            'neutralReview',
            'Absence de tension du neutre et liaisons adaptées revues par élément du scénario.',
            'G 32, 60',
          );
        if (d.cut === 'yes')
          add(
            'continuity',
            'Présence et maintien du shunt avant toute ouverture ou tout raccordement examinés.',
            'G 60',
          );
        if (d.equipment === 'yes')
          add(
            'equipReview',
            'Équipotentialité des engins, masses et structures examinée pour chaque position.',
            'G 42, 67 · M 18',
          );
        add(
          'protected',
          'Bilan de chaque arrivée et de chaque élément relié au CRCT, encadrements, continuité et repérage des limites revus.',
          'G 20–22 · M 10–17',
        );
        add(
          'potential',
          'Équipotentialité du poste et des masses étudiée. Traitement des neutres, induction et shunts avant toute ouverture revus.',
          'G 32, 60 · M 18',
        );
        add(
          'border',
          'Voisinages, balisage, limites des portiques souples si présents et cheminements revus.',
          'G 17–20',
        );
        break;
      case 'meeting':
        add(
          'briefed',
          'Briefing collectif tracé. Nature des travaux, état électrique, limites, durée, risques, moyens, rôles, coordination et rassemblement abordés.',
          'G 20',
        );
        if (d.third === 'yes')
          add(
            'handover',
            'Attestation fictive remise au tiers selon le document de coactivité',
            'M 18',
            true,
          );
        add('outside', 'Décision d’accès et ordre simulés documentés séparément de PEC.', 'G 20');
        break;
      case 'work':
        add(
          'moves',
          'Toutes les évolutions de poste sont recensées. Maintien des liaisons et de la continuité vérifié à chaque déplacement fictif.',
          'M 18 · G 60',
        );
        add('quality', 'Fin des activités et contrôle du travail fictif consignés.', 'G 21');
        break;
      case 'finish':
        if (d.third === 'yes')
          add('return', 'Avis de cessation du tiers reçu · référence fictive', 'M 19', true);
        add(
          'group',
          'Personnel rassemblé et informé de la fin de consignation et de l’interdiction d’accès.',
          'G 21',
        );
        add(
          'ready',
          'Zone restituable, ordre de retrait du chargé de travaux et dépose en ordre inverse examinés.',
          'M 19 · G 60',
        );
        break;
      case 'retrait':
        add(
          'inventory',
          'Inventaire rapproché du plan. Toutes les mesures complémentaires et les balisages du scénario sont retirés.',
          'M 19–20',
        );
        add(
          'exit',
          'Personnel évacué et informé du risque de remise sous tension. Outillage et matériels rangés, aucune entrave à la restitution ou aux circulations.',
          'G 21 · M 20',
        );
        add('cessation', 'Remise de l’avis fictif au représentant de l’exploitant tracée.', 'M 20');
        break;
      case 'end':
        add(
          'externalEnd',
          'Fin de l’exercice documentée. La déconsignation et la reprise des circulations relèvent des intervenants externes.',
          'M 21',
        );
        break;
    }
    return checks;
  }
  function steps(p, q, phase) {
    if (!q.job || !p.study || !['pose', 'retrait'].includes(phase)) return [];
    const j = q.job,
      d = p.study,
      dc = p.regime === DC,
      cv = isCV(q),
      feeder = q.type === 'feeder',
      remove = phase === 'retrait';
    const a = [],
      links = [],
      add = (id, label, detail, ref, input = false) => a.push({ id, label, detail, ref, input });
    const link = (id, label, pose, back, ref) => links.push({ id, label, pose, back, ref });
    add(
      'locate',
      'Identifier le repère',
      q.number +
        ' · ' +
        q.location +
        ' · ' +
        title(q) +
        '. Comparaison avec le piquetage et la fiche ' +
        j.route +
        '.',
      'M 4–6',
    );
    if (remove)
      add(
        'recall',
        'Revoir la dépose',
        'Personnel rassemblé et informé, accès interdit, ordre du chargé de travaux et concordance avec la pose.',
        'M 19 · G 21',
      );
    else
      add(
        'notification',
        'Notification en possession de l’opérateur',
        'Éléments couverts par la première étape, limites, créneau et indication individuelle du chargé de travaux rapprochés.',
        'M 9–10, 14',
      );
    if (!cv) {
      add(
        'return',
        'Identifier le retour traction',
        circuits[j.circuit] +
          ' · ' +
          j.crct +
          '. Bague ou spire sur file isolée à exclure. Si doute ou divergence avec le plan, déclarer un écart.',
        'G 37, 59, 62 · M 12, 16',
      );
    }
    if (!remove) {
      add(
        'gear',
        'Contrôle du matériel',
        j.gear +
          ' · État, contrôle périodique, EPI et notice. ' +
          (dc
            ? 'Câbles adaptés (guide · cuivre ≥ 95 mm² ou aluminium ≥ 120 mm²).'
            : 'Câbles adaptés (guide · cuivre ≥ 40 mm²), connexions contiguës non croisées.') +
          ' Têtes anti-éjection.' +
          (dc && ['2', '3'].includes(d.groups) ? ' Mains anti-éjection prévues.' : ''),
        'G 32, 62 · M 12, 15',
      );
      if (j.self === 'yes')
        add(
          'self',
          'Self prévue au plan',
          'Présence et montage selon les indications du gestionnaire et la fiche locale. Aucune déduction liée à la seule tension.',
          'M 12 · G 62',
        );
      if (d.near === 'yes' && dc && j.role === 'limit')
        add(
          'double',
          'Doublement près de la sous-station',
          'Rapprochement des deux dispositifs avec le plan pour cette arrivée.',
          'G 20',
        );
      if (cv)
        add(
          'variant',
          'Configuration de la CV',
          cvTypes[j.cv] +
            ' · ' +
            (j.cv === 'pair'
              ? 'Câble ' + j.length + ' m, perches réglementaires, continuité d’encadrement depuis le sol.'
              : j.cv === 'short'
                ? 'Équipotentialité uniquement. Plateforme ou nacelle équipée selon la fiche. Maintien de la fixation à la masse.'
                : 'Liaison masse–rail associée vérifiée.') +
            ' Ordre étudié sur la fiche locale.',
          'G 40–42, 60, 66–67 · M 18',
        );
      add(
        'meter',
        'Appareil de VAT identifié',
        'État visuel, domaine et délai constructeur vérifiés. Référence fictive de l’appareil à consigner.',
        'M 10, 14 · G 43, 62',
        true,
      );
      targets(j.targets).forEach((el, i) => {
        const ref = dc ? 'M 14–15 · G 43' : 'M 10 · G 62';
        add(
          'pre' + i,
          'Autotest avant · ' + el,
          (dc
            ? 'Cas illustré en continu · aimant et crochet au rail, contacts de test selon notice. Autotest avant montage sur perche.'
            : 'Cas illustré en alternatif · appareil fixé sur la perche isolante avant autotest.') +
            ' Résultat satisfaisant dans le scénario.',
          ref,
        );
        add(
          'vat' + i,
          'Résultat de VAT · ' + el,
          (cv || p.regime === AT || (dc && feeder)
            ? 'Point, contacts et méthode définis dans la fiche spécifique et la notice.'
            : dc
              ? 'Appareil sur perche, rail du CRCT et fil(s) de contact selon la notice.'
              : 'Cas illustré · point bas, au moins 5 s. ' +
                (feeder
                  ? 'Feeder hors alignement du fil de contact.'
                  : 'Caténaire à plus de 2 m d’un pendule ou d’une connexion.')) +
            ' Absence de tension rapportée pour cet élément uniquement.',
          ref,
        );
        add(
          'after' + i,
          'Autotest après · ' + el,
          'Fonctionnement contrôlé à nouveau selon la notice après cette VAT. Appareil retiré. Si anomalie, signaler un écart.',
          ref,
        );
      });
    }
    if (cv) {
      const ref = 'G 40–42, 66–67 · M 18';
      if (j.cv === 'short') {
        link(
          'cvShort',
          'Liaison courte',
          j.first + ' → ' + j.second + ' · montage selon le mode du poste équipé.',
          'Ordre inverse du mode spécifique, fixation côté masse maintenue.',
          ref,
        );
      } else {
        link(
          'cvA',
          j.cv === 'mass' ? 'Masse' : 'Premier côté de la CV',
          j.first + ' · ordre de la fiche spécifique, perches solidaires.',
          j.first + ' · dernier côté selon la fiche.',
          ref,
        );
        link(
          'cvB',
          j.cv === 'mass' ? 'Conducteur' : 'Second côté de la CV',
          j.second + ' · continuité et équipotentialité examinées.',
          j.second + ' · premier côté selon la fiche.',
          ref,
        );
      }
    } else {
      link(
        'rail1',
        dc ? 'Main de prise au rail' : 'Première main au rail',
        (dc
          ? 'Patin gratté, prise serrée sur la file CRCT identifiée.'
          : 'Rail nettoyé, prise sur la file CRCT identifiée.') + ' Câble tenu par sa partie isolée.',
        'Retrait en dernier selon la fiche.',
        'G 37, 63 · M 11–12, 16',
      );
      if (!dc)
        link(
          'rail2',
          'Seconde main au rail',
          (j.circuit === 'mono'
            ? 'Même file CRCT en monorail, jamais la file isolée.'
            : 'Autre file participant au CRCT.') + ' Rail nettoyé, câble tenu par la partie isolée.',
          'Avant la première main selon le montage documenté.',
          'M 11–12 · G 63',
        );
      if (q.type === 'support')
        link(
          'support',
          'Prise sur le support',
          'Contact serré sur la masse du support après le rail. Câble tenu par sa partie isolée.',
          'Après la tête, avant la prise au rail.',
          'G 39, 65',
        );
      link(
        'hook',
        'Tête de perche',
        (feeder
          ? 'Accrochage feeder selon la fiche particulière.'
          : dc
            ? j.contact === 'porteur'
              ? 'Porteur auxiliaire prévu.'
              : 'Fil de contact prévu.'
            : 'Accrochage à l’aplomb des mains, hors bras de rappel.') +
          ' Perche isolante et accrochage maintenus solidaires.',
        'Tête en premier, perche solidaire du dispositif.',
        'G 37, 39, 63, 65 · M 13, 17',
      );
    }
    if (remove) links.reverse();
    for (const l of links)
      add(l.id, (remove ? 'Dépose · ' : 'Pose · ') + l.label, remove ? l.back : l.pose, l.ref);
    if (!remove && j.role === 'limit')
      add(
        'flag',
        'Repérage de l’encadrement',
        'Limite matérialisée par drapeau triangulaire bleu.' +
          (d.night === 'yes' ? ' Éclairage complémentaire de nuit ou en tunnel.' : ''),
        'M 13, 17 · G 20',
      );
    add(
      'balance',
      remove ? 'Retour du matériel' : 'Bilan du repère',
      remove
        ? 'Éléments et signalisation récupérés et rapprochés de la pose fictive.'
        : 'Concordance avec le plan, continuité et liaisons contrôlées dans le scénario.',
      'G 20–22 · M 18–20',
    );
    return a;
  }
  const receipts = (s) => ['meeting', 'finish'].includes(s.phase);
  const references = {
    brief: 'Demande A',
    attest: 'Notification B',
    pose: 'Bilan des protections',
    meeting: 'Briefing et ordre fictif',
    work: 'Fin des travaux',
    finish: 'Rassemblement et retrait',
    retrait: 'Avis de cessation C',
    end: 'Retour de l’exploitant',
  };
  return {
    issues,
    steps,
    gates,
    sample,
    band,
    receipts,
    rankBack,
    regimes,
    names,
    roles,
    cvTypes,
    circuits,
    types,
    title,
    isCV,
    targets,
    yesNo,
    references,
  };
})();
if (typeof module !== 'undefined') module.exports = PECField;
