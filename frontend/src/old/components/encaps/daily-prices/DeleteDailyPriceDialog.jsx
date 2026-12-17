import { useState } from 'react';
import DeleteDialog from '../../ui/DeleteDialog';
import DailyPriceService from '@/services/DailyPriceService.js';

const DeleteDailyPriceDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new DailyPriceService();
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
      message={'Are you sure you want to delete this Daily Price?'}
    ></DeleteDialog>
  );
};

export default DeleteDailyPriceDialog;
