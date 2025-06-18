import { readdirSync, readFileSync, writeFileSync, existsSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

// Obtenir le chemin du répertoire actuel
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));

// Dossiers à analyser (chemins relatifs au script)
const sourceDirs = [
  '../src',
  '../app',
  '../components',
  '../services',
  '../screens'
].map(dir => join(__dirname, dir));

// Extensions de fichiers à analyser
const fileExtensions = ['.js', '.jsx', '.ts', '.tsx'];

// Fonction pour mettre à jour les fichiers
function updateFiles(dir) {
  try {
    const files = readdirSync(dir, { withFileTypes: true });
    
    files.forEach(file => {
      try {
        const fullPath = join(dir, file.name);
        
        if (file.isDirectory()) {
          updateFiles(fullPath);
        } else if (fileExtensions.includes(extname(file.name).toLowerCase())) {
          const content = readFileSync(fullPath, 'utf8');
          
          // Remplacer les références
          const updatedContent = content
            .replace(/etablissements/gi, 'merchant_profiles')
            .replace(/etablissement/gi, 'merchant');
          
          // Écrire uniquement si des modifications ont été apportées
          if (content !== updatedContent) {
            writeFileSync(fullPath, updatedContent, 'utf8');
            console.log(`✅ Mise à jour: ${fullPath}`);
          }
        }
      } catch (error) {
        console.error(`❌ Erreur lors du traitement du fichier:`, error);
      }
    });
  } catch (error) {
    console.error(`❌ Erreur lors de la lecture du répertoire ${dir}:`, error);
  }
}

// Exécuter les mises à jour
console.log('Début de la mise à jour des références...');

sourceDirs.forEach(dir => {
  if (existsSync(dir)) {
    console.log(`\n📂 Traitement du dossier: ${dir}`);
    updateFiles(dir);
  } else {
    console.log(`⚠️ Dossier non trouvé: ${dir}`);
  }
});

console.log('\n✅ Mise à jour des références terminée!');
