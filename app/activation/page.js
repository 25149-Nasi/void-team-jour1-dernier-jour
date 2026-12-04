import ActivationContenu from "./ActivationContenu";

// Le <main id="contenu"> et le lien d'évitement sont fournis par le layout racine :
// on n'en ajoute pas un second ici (un seul <main> par page).
export default function ActivationPage() {
  return <ActivationContenu />;
}
