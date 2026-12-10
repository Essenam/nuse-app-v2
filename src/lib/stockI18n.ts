// Strings for "Mon stock" (inventaire) and the profile picture.
import { translations } from '@/lib/i18n';

const en: Record<string, string> = {
  stockTitle: 'My stock',
  stockHomeSub: 'Your products and how many you have',
  stockToggle: 'Show "My stock"',
  stockAdd: 'Add a product',
  stockEdit: 'Change this product',
  stockName: 'Product name',
  stockQty: 'How many do you have?',
  stockPrice: 'Selling price (optional)',
  stockPhoto: 'Add a photo',
  stockPhotoChange: 'Change photo',
  stockEmpty: 'No products yet. Add your first one!',
  stockItems: '{n} items in stock',
  stockValue: 'Worth about {amount} CFA',
  stockLow: 'Almost finished',
  stockOut: 'Finished',
  stockDelete: 'Remove this product?',
  stockSaved: 'Saved',
  avatarAdd: 'Add my photo',
  avatarChange: 'Change my photo',
  avatarRemove: 'Remove photo',
};
const fr: Record<string, string> = {
  stockTitle: 'Mon stock',
  stockHomeSub: 'Vos produits et combien il vous en reste',
  stockToggle: 'Afficher « Mon stock »',
  stockAdd: 'Ajouter un produit',
  stockEdit: 'Modifier ce produit',
  stockName: 'Nom du produit',
  stockQty: 'Combien en avez-vous ?',
  stockPrice: 'Prix de vente (facultatif)',
  stockPhoto: 'Ajouter une photo',
  stockPhotoChange: 'Changer la photo',
  stockEmpty: 'Pas encore de produit. Ajoutez le premier !',
  stockItems: '{n} articles en stock',
  stockValue: 'Valeur d\u2019environ {amount} CFA',
  stockLow: 'Bientôt fini',
  stockOut: 'Fini',
  stockDelete: 'Retirer ce produit ?',
  stockSaved: 'Enregistré',
  avatarAdd: 'Ajouter ma photo',
  avatarChange: 'Changer ma photo',
  avatarRemove: 'Retirer la photo',
};
for (const [lang, block] of [['en', en], ['fr', fr], ['ewe', fr]] as const) {
  translations[lang] = { ...block, ...(translations[lang] ?? {}) };
}
