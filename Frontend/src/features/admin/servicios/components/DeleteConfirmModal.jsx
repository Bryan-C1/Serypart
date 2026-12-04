export function DeleteConfirmModal({ deleteId, onCancel, onConfirm, error }) {
  if (deleteId === null) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-lg max-w-sm w-full p-6">
        {error ? (
          <>
            <h2 className="text-lg font-semibold mb-2">No se puede eliminar el servicio</h2>
            <p role="alert" className="text-muted-foreground mb-6">{error}</p>
            <div className="flex justify-end">
              <button onClick={onCancel} className="px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors">
                Entendido
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold mb-2">Eliminar servicio</h2>
            <p className="text-muted-foreground mb-6">
              ¿Estás seguro de que deseas eliminar este servicio? Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={onCancel} className="px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors">
                Cancelar
              </button>
              <button
                onClick={() => onConfirm(deleteId)}
                className="px-4 py-2 bg-destructive text-white rounded-lg hover:bg-destructive/80 transition-colors"
              >
                Eliminar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
