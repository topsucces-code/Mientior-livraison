import { createClient } from '@supabase/supabase-js';
import { promises as fs } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import fetch from 'node-fetch';

// Charger les variables d'environnement depuis le fichier .env à la racine du projet
const envPath = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.env');
console.log('Chemin du fichier .env:', envPath);

try {
  dotenv.config({ path: envPath });
  console.log('Fichier .env chargé avec succès');
} catch (error) {
  console.error('Erreur lors du chargement du fichier .env:', error);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Afficher les variables d'environnement chargées (pour le débogage)
console.log('URL Supabase:', process.env.EXPO_PUBLIC_SUPABASE_URL ? '✅ Configuré' : '❌ Manquant');
console.log('Clé Supabase:', process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ? '✅ Configuré' : '❌ Manquant');

// Lire directement le fichier .env
let envConfig = {};
try {
  const envContent = await fs.readFile(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const [key, ...value] = line.split('=');
    if (key && value) {
      envConfig[key.trim()] = value.join('=').trim();
    }
  });
  console.log('Configuration chargée depuis .env:', Object.keys(envConfig).join(', '));
} catch (error) {
  console.error('Erreur lors de la lecture du fichier .env:', error);
  process.exit(1);
}

// Configuration Supabase
const supabaseUrl = envConfig.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = envConfig.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Erreur: Les variables d\'environnement Supabase ne sont pas configurées dans le fichier .env');
  console.log('Assurez-vous que EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY sont définis dans le fichier .env');
  process.exit(1);
}

// Créer un client Supabase
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Fonction pour exécuter du SQL via l'API REST
async function executeSql(sql) {
  const url = `${supabaseUrl}/rest/v1/rpc/execute_sql`;
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      },
      body: JSON.stringify({
        query: sql
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Erreur inconnue lors de l\'exécution de la requête SQL');
    }

    return await response.json();
  } catch (error) {
    // Ignorer les erreurs de type "déjà existant"
    if (error.message.includes('already exists')) {
      console.log('  - Ignoré (existe déjà)');
      return { data: null, error: null };
    }
    throw error;
  }
}

async function runMigration(fileName) {
  try {
    console.log(`\nExécution de la migration: ${fileName}`);
    const filePath = join(__dirname, '..', '..', fileName);
    const sql = await fs.readFile(filePath, 'utf8');
    
    // Exécuter le script SQL complet
    console.log(`Exécution du script: ${fileName}`);
    
    // Diviser les instructions SQL tout en préservant les blocs BEGIN/END
    const statements = [];
    let currentStatement = '';
    let inBeginBlock = false;
    
    sql.split(';').forEach(part => {
      const trimmed = part.trim();
      if (!trimmed) return;
      
      currentStatement += (currentStatement ? ';' : '') + part;
      
      // Vérifier si nous sommes dans un bloc BEGIN/END
      if (trimmed.toUpperCase().includes('BEGIN')) {
        inBeginBlock = true;
      }
      
      if (trimmed.toUpperCase().includes('END') && inBeginBlock) {
        inBeginBlock = false;
      }
      
      // Si nous ne sommes pas dans un bloc, ajouter l'instruction complète
      if (!inBeginBlock) {
        statements.push(currentStatement);
        currentStatement = '';
      }
    });
    
    // Ajouter la dernière instruction si nécessaire
    if (currentStatement.trim()) {
      statements.push(currentStatement);
    }
    
    // Exécuter chaque instruction
    for (const statement of statements) {
      const trimmed = statement.trim();
      if (!trimmed) continue;
      
      console.log(`  - Exécution: ${trimmed.substring(0, 100)}${trimmed.length > 100 ? '...' : ''}`);
      
      try {
        await executeSql(trimmed);
      } catch (error) {
        // Ignorer les erreurs de type "déjà existant"
        if (!error.message.includes('already exists')) {
          throw error;
        }
      }
    }
    
    console.log(`✅ Migration réussie: ${fileName}`);
    return true;
  } catch (error) {
    console.error(`❌ Erreur lors de la lecture/exécution de ${fileName}:`, error.message);
    return false;
  }
}

async function main() {
  console.log('Début des migrations Supabase...');
  
  try {
        // Vérifier la connexion à Supabase
    console.log('\nVérification de la connexion à Supabase...');
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/`, {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`Erreur HTTP ${response.status}`);
      }
      
      console.log('✅ Connecté à Supabase avec succès');
    } catch (error) {
      console.error('❌ Erreur de connexion à Supabase:', error.message);
      process.exit(1);
    }

    // 2. Exécuter les migrations
    const migrations = [
      'schema_livraison_africaine.sql',
      'supabase/migrations/20241201000000_enable_rls_policies.sql',
      'scripts/seed-data.sql'
    ];

    let allSuccess = true;
    for (const migration of migrations) {
      const success = await runMigration(migration);
      if (!success) {
        console.error(`❌ Échec de la migration: ${migration}`);
        allSuccess = false;
      }
    }

    if (allSuccess) {
      console.log('\n✅ Toutes les migrations ont été exécutées avec succès!');
    } else {
      console.log('\n⚠️ Certaines migrations ont échoué. Vérifiez les erreurs ci-dessus.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Erreur lors de l\'exécution des migrations:', error);
    process.exit(1);
  }
}

// Exécuter la fonction principale
main().catch(error => {
  console.error('❌ Erreur inattendue:', error);
  process.exit(1);
});
