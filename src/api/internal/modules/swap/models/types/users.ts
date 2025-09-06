export interface UserDB {
  id: string;
  slug: string;
  displayName: string | null;
  avatarUrl: string | null;
  //   createdAt: FirebaseFirestore.Timestamp;
  //   updatedAt: FirebaseFirestore.Timestamp;
  walletAddress: string;
  privateKeyPath: string;
  //   deletedAt: FirebaseFirestore.Timestamp | null;
  providerDetails: ProviderDetails[];
}

export interface ProviderDetails {
  providerName: string;
  providerUserID: string;
  photoURL: string | null;
  displayName: string | null;
}
