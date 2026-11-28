type ShopSettings = {
  shopName: string
  phoneNumber: string | null
  address: string | null
  inspectionFeeEnabled: boolean
  defaultInspectionFeeInCents: number | null
  updatedAtUtc: string
}

type ShopSettingsInput = {
  shopName: string
  phoneNumber?: string | null
  address?: string | null
  inspectionFeeEnabled: boolean
  defaultInspectionFeeInCents?: number | null
}
