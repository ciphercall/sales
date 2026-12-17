import { useState } from 'react';
import DeleteDialog from '../../ui/DeleteDialog';
import FeedDraftService from '@/services/FeedDraftService.js';

const DeleteFeedDraftDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new FeedDraftService();
      const data = await svc.delete(id);

      await onSuccess();
    } catch (err) {
      console.log(err);
      throw err;
    }
  }

  return (
    <DeleteDialog
      open={open}
      setOpen={setOpen}
      title='Delete'
      label='Delete'
      onConfirm={onConfirm}
      message={'Are you sure you want to delete this Feed Draft?'}
    ></DeleteDialog>
  );
};

export default DeleteFeedDraftDialog;
