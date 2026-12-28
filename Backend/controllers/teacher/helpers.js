export const guardOrRespond = async (res, guardPromise) => {
  try {
    return await guardPromise;
  } catch (error) {
    if (error.statusCode) {
      res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
      return null;
    }
    throw error;
  }
};
