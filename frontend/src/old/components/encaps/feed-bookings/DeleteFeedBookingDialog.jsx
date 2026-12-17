import { useState } from 'react';
import DeleteDialog from '../../ui/DeleteDialog';
import FeedBookingService from '@/services/FeedBookingService.js';

const DeleteFeedBookingDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new FeedBookingService();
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
      message={'Are you sure you want to delete this Feed Booking?'}
    ></DeleteDialog>
  );
};

export default DeleteFeedBookingDialog;
