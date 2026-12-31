/** بيانات البراند الثابتة (من صاحب البراند). غيّرها هنا بس. */
export const BRAND = {
  name: "Arabia Store",
  phoneLocal: "01284036110",
  phoneIntl: "201284036110",
  street: "شارع 30",
  locality: "المندرة",
  governorate: "الإسكندرية",
} as const;
export const FULL_ADDRESS = `${BRAND.governorate}، ${BRAND.locality}، ${BRAND.street}`;
