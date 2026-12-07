import { describe, expect, it } from 'vitest';
import { createPostFormSchema, getEmptyPostForm } from '../constants/postForm';


const validForm = () => ({
  ...getEmptyPostForm(),
  category: 'jobs',
  subcategory: 'vacancies',
  productName: 'Motorista com carta',
  price: '150000',
  cityId: 'luanda',
  images: [{ base64: 'data:image/jpeg;base64,AAAA', mimeType: 'image/jpeg' }],
});

describe('createPostFormSchema', () => {
  it('объявление без описания проходит проверку', async () => {
    await expect(createPostFormSchema().isValid(validForm())).resolves.toBe(true);
  });

  it('без фото, заголовка или цены форма не проходит', async () => {
    const schema = createPostFormSchema();

    await expect(schema.isValid({ ...validForm(), images: [] })).resolves.toBe(false);
    await expect(schema.isValid({ ...validForm(), productName: '' })).resolves.toBe(false);
    await expect(schema.isValid({ ...validForm(), price: '' })).resolves.toBe(false);
  });
});
