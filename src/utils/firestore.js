export const datos = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));

