const allText = `T.C. Kimlik No / TR Identity No
12 345 678 901
Soyadı / Surname`;

const cleanText = allText.replace(/(?<=\d)\s+(?=\d)/g, '');
console.log("CLEAN TEXT:\n", cleanText);

const tcRegex = /\b([1-9][0-9]{10})\b/g;
const tcMatches = cleanText.match(tcRegex);
console.log("TC MATCHES:", tcMatches);
