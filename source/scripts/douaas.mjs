// Génère src/data/douaas.ts depuis le paquet quran-json (texte uthmani, QuranEnc). Aucun texte arabe n'est saisi à la main.
// Seules retouches : signe d'ouverture ۞ et signe de pause final retirés, chadda d'assimilation retirée sur le premier mot.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const q = createRequire(import.meta.url)(process.argv[2]);
const L = [
 [20,114,14,16,'Seigneur, augmente mon savoir.'],
 [2,201,3,13,'Notre Seigneur, accorde-nous un bien ici-bas et un bien dans l’au-delà, et protège-nous du châtiment du Feu.'],
 [2,127,7,13,'Notre Seigneur, accepte ceci de notre part. C’est Toi qui entends tout et qui sais tout.'],
 [2,286,12,18,'Notre Seigneur, ne nous tiens pas rigueur de nos oublis ni de nos erreurs.'],
 [2,286,30,44,'Notre Seigneur, ne nous charge pas de ce que nous ne pouvons porter. Efface nos fautes, pardonne-nous et fais-nous miséricorde. Tu es notre Maître.'],
 [3,8,0,14,'Notre Seigneur, ne laisse pas nos cœurs dévier après nous avoir guidés, et accorde-nous Ta miséricorde. C’est Toi le Grand Donateur.'],
 [3,16,2,10,'Notre Seigneur, nous avons cru : pardonne-nous nos péchés et protège-nous du châtiment du Feu.'],
 [3,38,5,14,'Seigneur, accorde-moi, venant de Toi, une descendance bonne. Tu entends bien la prière.'],
 [3,53,0,8,'Notre Seigneur, nous avons cru à ce que Tu as révélé et suivi le Messager. Inscris-nous parmi ceux qui témoignent.'],
 [3,147,6,14,'Notre Seigneur, pardonne-nous nos péchés et nos excès, et affermis nos pas.'],
 [7,23,1,11,'Notre Seigneur, nous nous sommes fait du tort à nous-mêmes. Si Tu ne nous pardonnes pas et ne nous fais pas miséricorde, nous serons parmi les perdants.'],
 [7,126,10,15,'Notre Seigneur, déverse sur nous la patience et fais-nous mourir soumis à Toi.'],
 [14,40,0,8,'Seigneur, fais que j’accomplisse la prière, ainsi que ma descendance. Notre Seigneur, accepte mon invocation.'],
 [14,41,0,7,'Notre Seigneur, pardonne-moi, ainsi qu’à mes parents et aux croyants, le jour où les comptes seront rendus.'],
 [17,24,7,11,'Seigneur, fais-leur miséricorde à tous deux, comme ils m’ont élevée quand j’étais petite.'],
 [17,80,1,13,'Seigneur, fais que j’entre par une entrée de vérité et que je sorte par une sortie de vérité, et accorde-moi, venant de Toi, un pouvoir qui me soutienne.'],
 [18,10,6,15,'Notre Seigneur, accorde-nous Ta miséricorde et prépare-nous, dans notre situation, une juste conduite.'],
 [20,25,1,4,'Seigneur, ouvre-moi la poitrine…',[20,26,0,2],'…et facilite ma tâche.'],
 [21,87,14,22,'Il n’y a de divinité que Toi. Gloire à Toi. J’ai été parmi les injustes.'],
 [21,89,4,10,'Seigneur, ne me laisse pas seule, alors que Tu es le meilleur des héritiers.'],
 [23,29,1,7,'Seigneur, accorde-moi une arrivée bénie. Tu es le meilleur de ceux qui accueillent.'],
 [23,109,6,13,'Notre Seigneur, nous avons cru : pardonne-nous et fais-nous miséricorde. Tu es le meilleur des miséricordieux.'],
 [23,118,1,6,'Seigneur, pardonne et fais miséricorde. Tu es le meilleur des miséricordieux.'],
 [25,74,2,12,'Notre Seigneur, fais de nos conjoints et de nos descendants la joie de nos yeux, et fais de nous un modèle pour les pieux.'],
 [26,83,0,5,'Seigneur, accorde-moi la sagesse et compte-moi parmi les vertueux.'],
 [27,19,5,23,'Seigneur, inspire-moi de Te remercier pour les bienfaits que Tu m’as accordés, ainsi qu’à mes parents, et de faire une bonne action que Tu agrées. Fais-moi entrer, par Ta miséricorde, parmi Tes serviteurs vertueux.'],
 [28,16,1,6,'Seigneur, je me suis fait du tort à moi-même : pardonne-moi.'],
 [28,24,7,14,'Seigneur, j’ai grand besoin de tout bien que Tu feras descendre vers moi.'],
 [59,10,5,11,'Notre Seigneur, pardonne-nous, ainsi qu’à nos frères qui nous ont précédés dans la foi.'],
 [60,4,45,51,'Notre Seigneur, c’est en Toi que nous plaçons notre confiance, vers Toi que nous revenons, et vers Toi est le devenir.'],
 [66,8,34,44,'Notre Seigneur, parfais pour nous notre lumière et pardonne-nous. Tu es capable de toute chose.'],
];
const cut = (s,a,i,j) => q[s-1].verses[a-1].text.split(' ').slice(i,j+1).join(' ');
const clean = (t) => t.replace(/^۞/,'').replace(/^ر\u0651/,'ر').replace(/^ر([\u064B-\u0650])\u0651/,'ر$1').replace(/[\u06D6-\u06DC]+$/,'');
const out = L.map(([s,a,i,j,fr,b,fr2]) => ({ id:`${s}:${a}`+(i===30?'b':''), ar: clean(cut(s,a,i,j)+(b?' '+cut(...b):'')), fr: b?fr.replace('…','')+' '+fr2.replace('…',''):fr, ref:`Coran · ${s}:${a}${b?`-${b[1]}`:''}` }));
writeFileSync('src/data/douaas.ts', `// Fichier généré par scripts/douaas.mjs — ne pas modifier l'arabe à la main.\n// Arabe : quran-json 3.1.2 (QuranEnc, CC BY-SA 4.0). Traductions françaises : rédigées pour Dear Me, à relire par la propriétaire.\nexport interface Douaa { id: string; ar: string; fr: string; ref: string }\nexport const DOUAAS: Douaa[] = ${JSON.stringify(out,null,1)};\n`);
console.log(out.length, out.map(o=>o.ref+' '+o.ar).join('\n'));
