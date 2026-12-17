import { useState } from 'react';
import DeleteDialog from '../../ui/DeleteDialog';
import EggReceiveService from '@/services/EggReceiveService.js';

const DeleteEggReceiveDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new EggReceiveService();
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
      message={'Are you sure you want to delete this Egg Receive?'}
    ></DeleteDialog>
  );
};

export default DeleteEggReceiveDialog;
