import wiopriph from '@wiopriph/eslint-config';


export default [
  // сгенерировано `supabase gen types`, руками не правится
  { ignores: ['types/database.types.ts'] },
  ...wiopriph,
  { rules: { curly: ['error', 'all'] } },
];
