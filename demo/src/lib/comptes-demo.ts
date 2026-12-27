// Comptes d'équipe factices, pour la démonstration seulement. À remplacer par de vrais comptes côté serveur.
export type Role = 'secretariat' | 'gestionnaire' | 'pdg'
export const EQUIPE: { role: Role; nom: string; email: string; mdp: string }[] = [
  { role: 'secretariat', nom: 'Secrétaire 1', email: 'secretariat@demo.test', mdp: 'demo-secretariat' },
  { role: 'gestionnaire', nom: 'Gestionnaire', email: 'gestion@demo.test', mdp: 'demo-gestion' },
  { role: 'pdg', nom: 'PDG', email: 'pdg@demo.test', mdp: 'demo-pdg' },
]
