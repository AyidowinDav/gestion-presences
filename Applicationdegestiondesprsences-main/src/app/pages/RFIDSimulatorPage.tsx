import { useState } from 'react';
import { Radio, CheckCircle, XCircle, Clock, User } from 'lucide-react';

const salles = [
  { id: 1, nom: 'Salle A101' },
  { id: 2, nom: 'Salle A102' },
  { id: 3, nom: 'Salle B201' },
  { id: 4, nom: 'Amphithéâtre 1' },
];

const mockUsers = {
  'A1B2C3D4': {
    nom: 'DIALLO',
    prenom: 'Amadou',
    type: 'Étudiant',
    matricule: 'ETU2023001',
    filiere: 'Génie Logiciel',
    niveau: 'L3',
    status: 'actif',
  },
  'E5F6G7H8': {
    nom: 'SALL',
    prenom: 'Fatou',
    type: 'Étudiant',
    matricule: 'ETU2023002',
    filiere: 'Génie Logiciel',
    niveau: 'L3',
    status: 'actif',
  },
  'T1A2B3C4': {
    nom: 'FALL',
    prenom: 'Mamadou',
    type: 'Enseignant',
    grade: 'Docteur',
    status: 'actif',
  },
};

export default function RFIDSimulatorPage() {
  const [uid, setUid] = useState('');
  const [selectedSalle, setSelectedSalle] = useState('');
  const [actionType, setActionType] = useState<'entree' | 'sortie'>('entree');
  const [result, setResult] = useState<any>(null);

  const handleSimulate = () => {
    if (!uid || !selectedSalle) {
      setResult({
        success: false,
        message: 'Veuillez remplir tous les champs',
      });
      return;
    }

    const user = mockUsers[uid];

    if (!user) {
      setResult({
        success: false,
        message: 'UID RFID non reconnu',
        details: 'Ce badge n\'est pas enregistré dans le système',
      });
      return;
    }

    if (user.status !== 'actif') {
      setResult({
        success: false,
        message: 'Accès refusé',
        details: 'Ce badge est inactif',
      });
      return;
    }

    // Simulation réussie
    setResult({
      success: true,
      message: `${actionType === 'entree' ? 'Entrée' : 'Sortie'} enregistrée avec succès`,
      user: user,
      time: new Date().toLocaleTimeString('fr-FR'),
      salle: salles.find((s) => s.id === parseInt(selectedSalle))?.nom,
      actionType: actionType,
    });
  };

  const handleReset = () => {
    setUid('');
    setSelectedSalle('');
    setActionType('entree');
    setResult(null);
  };

  const quickFill = (uidValue: string) => {
    setUid(uidValue);
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Simulateur RFID</h1>
        <p className="text-gray-600 mt-1">Testez le système de badge RFID</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulaire de simulation */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Radio className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Simulation de badge</h2>
          </div>

          <div className="space-y-4">
            {/* UID RFID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                UID RFID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={uid}
                onChange={(e) => setUid(e.target.value.toUpperCase())}
                placeholder="Ex: A1B2C3D4"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <p className="text-xs text-gray-500 w-full">Exemples rapides:</p>
                <button
                  onClick={() => quickFill('A1B2C3D4')}
                  className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  Étudiant 1
                </button>
                <button
                  onClick={() => quickFill('E5F6G7H8')}
                  className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  Étudiant 2
                </button>
                <button
                  onClick={() => quickFill('T1A2B3C4')}
                  className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  Enseignant
                </button>
              </div>
            </div>

            {/* Salle */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Salle <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedSalle}
                onChange={(e) => setSelectedSalle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              >
                <option value="">Sélectionner une salle</option>
                {salles.map((salle) => (
                  <option key={salle.id} value={salle.id}>
                    {salle.nom}
                  </option>
                ))}
              </select>
            </div>

            {/* Type d'action */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type d'action <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-4">
                <label className="flex items-center flex-1">
                  <input
                    type="radio"
                    name="actionType"
                    value="entree"
                    checked={actionType === 'entree'}
                    onChange={() => setActionType('entree')}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">Entrée</span>
                </label>
                <label className="flex items-center flex-1">
                  <input
                    type="radio"
                    name="actionType"
                    value="sortie"
                    checked={actionType === 'sortie'}
                    onChange={() => setActionType('sortie')}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">Sortie</span>
                </label>
              </div>
            </div>

            {/* Boutons */}
            <div className="flex gap-3 pt-4">
              <button
                onClick={handleSimulate}
                className="flex-1 flex items-center justify-center px-4 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
              >
                <Radio className="w-5 h-5 mr-2" />
                Simuler le badge
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-3 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                Réinitialiser
              </button>
            </div>
          </div>
        </div>

        {/* Résultat de la simulation */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Résultat</h2>

          {!result && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Radio className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500">En attente de simulation...</p>
            </div>
          )}

          {result && !result.success && (
            <div className="space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
                  <XCircle className="w-12 h-12 text-red-600" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-red-900 mb-2">{result.message}</h3>
                {result.details && <p className="text-red-600">{result.details}</p>}
              </div>
            </div>
          )}

          {result && result.success && (
            <div className="space-y-6">
              <div className="flex items-center justify-center">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
              </div>

              <div className="text-center">
                <h3 className="text-xl font-bold text-green-900 mb-1">{result.message}</h3>
                <div className="flex items-center justify-center text-gray-600 mt-2">
                  <Clock className="w-4 h-4 mr-2" />
                  <span className="text-sm">{result.time}</span>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Type</span>
                  <span className="text-sm font-semibold text-gray-900">{result.user.type}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Nom</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {result.user.prenom} {result.user.nom}
                  </span>
                </div>
                {result.user.matricule && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Matricule</span>
                    <span className="text-sm font-mono text-gray-900">{result.user.matricule}</span>
                  </div>
                )}
                {result.user.grade && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Grade</span>
                    <span className="text-sm text-gray-900">{result.user.grade}</span>
                  </div>
                )}
                {result.user.filiere && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Filière</span>
                    <span className="text-sm text-gray-900">{result.user.filiere}</span>
                  </div>
                )}
                {result.user.niveau && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Niveau</span>
                    <span className="text-sm text-gray-900">{result.user.niveau}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                  <span className="text-sm text-gray-600">Salle</span>
                  <span className="text-sm font-semibold text-blue-600">{result.salle}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Action</span>
                  <span
                    className={`text-sm font-semibold ${
                      result.actionType === 'entree' ? 'text-green-600' : 'text-orange-600'
                    }`}
                  >
                    {result.actionType === 'entree' ? 'Entrée' : 'Sortie'}
                  </span>
                </div>
              </div>

              {result.user.type === 'Étudiant' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    <strong>Statut de présence:</strong> Présent (
                    {result.actionType === 'entree' ? 'Arrivée' : 'Départ'} enregistré)
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Informations complémentaires */}
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl shadow-sm border border-blue-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Informations sur le simulateur
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">
              Fonctionnement du système
            </h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Badge l'UID RFID à l'entrée de la salle</li>
              <li>• Le système vérifie l'identité et les autorisations</li>
              <li>• Enregistrement automatique de l'heure d'entrée/sortie</li>
              <li>• Mise à jour en temps réel du statut de présence</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Codes de test</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• <code className="bg-white px-1 py-0.5 rounded">A1B2C3D4</code> - Étudiant 1 (Actif)</li>
              <li>• <code className="bg-white px-1 py-0.5 rounded">E5F6G7H8</code> - Étudiant 2 (Actif)</li>
              <li>• <code className="bg-white px-1 py-0.5 rounded">T1A2B3C4</code> - Enseignant (Actif)</li>
              <li>• Autres codes - Badge non reconnu</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
