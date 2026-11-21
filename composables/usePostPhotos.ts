import { useImageCompression } from '~/composables/useImageCompression';
import type { ImageInput } from '~/types/post';
import { MAX_POST_PHOTOS, splitByPhotoLimit } from '~/utils/postDraft';


/**
 * Фото в форме объявления: добавление со сжатием, обложка, удаление.
 * Сжатие на клиенте: телефонам на медленном интернете легче отдать
 * ~200КБ webp, чем 5МБ оригинал; сервер не перекодирует.
 */
export function usePostPhotos(images: Ref<ImageInput[]>, onPhotosAdded: () => void) {
  const { compressMany } = useImageCompression();

  const isCompressing = ref(false);
  const compressProgress = ref('');
  const compressError = ref('');
  const photoLimitNotice = ref('');

  const deletePhoto = (index: number) => {
    images.value.splice(index, 1);
    photoLimitNotice.value = '';
  };

  const makeCover = (index: number) => {
    const [photo] = index > 0 ? images.value.splice(index, 1) : [];

    if (photo) {
      images.value.unshift(photo);
    }
  };

  const addFiles = async (selectedFiles: File[]) => {
    // лишние фото отсекаем до сжатия: сервер отклонил бы весь запрос уже после загрузки
    const { accepted: files, rejectedCount } = splitByPhotoLimit(selectedFiles, images.value.length);

    if (rejectedCount) {
      const rejectedText = rejectedCount === 1 ?
        '1 foto não foi adicionada' :
        `${rejectedCount} fotos não foram adicionadas`;

      photoLimitNotice.value = `Máximo de ${MAX_POST_PHOTOS} fotos por anúncio: ${rejectedText}.`;
    } else {
      photoLimitNotice.value = '';
    }

    if (!files.length) {
      return;
    }

    isCompressing.value = true;
    compressProgress.value = `0 / ${files.length}`;

    try {
      const { done, failed } = await compressMany(files, 'photo', (processed, total) => {
        compressProgress.value = `${processed} / ${total}`;
      });

      images.value.push(...done);

      if (done.length) {
        onPhotosAdded();
      }

      if (failed.length) {
        compressError.value = failed.length === 1 ?
          'Uma foto não pôde ser processada. Tente outro ficheiro.' :
          `${failed.length} fotos não puderam ser processadas. Tente outros ficheiros.`;
      } else {
        compressError.value = '';
      }
    } finally {
      isCompressing.value = false;
    }
  };

  return {
    isCompressing,
    compressProgress,
    compressError,
    photoLimitNotice,
    deletePhoto,
    makeCover,
    addFiles,
  };
}
