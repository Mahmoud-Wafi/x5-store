/** بيانات البراند الثابتة (من صاحب البراند). غيّرها هنا بس. */
export const BRAND = {
  name: "X5",
  phoneLocal: "01284036110",
  phoneIntl: "201284036110",
  addressLine: "شارع الشعراوي، أبو المطامير",
  governorate: "البحيرة",
} as const;
export const FULL_ADDRESS = `${BRAND.addressLine}، ${BRAND.governorate}`;
