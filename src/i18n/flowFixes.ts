const jobActions = {
  en: { openPin: 'Open task pin', openPinFailed: 'Could not open the task pin. Try again.', messageCustomer: 'Message customer', messageProvider: 'Message provider' },
  'ur-Latn': { openPin: 'Task ka pin kholein', openPinFailed: 'Task ka pin nahi khul saka. Dobara koshish karein.', messageCustomer: 'Customer ko message karein', messageProvider: 'Provider ko message karein' },
};

const flow = {
  en: { photos: 'Task photos', photo: 'Task photo {{count}}', imageUnavailable: 'This photo is not ready or could not load. Refresh to retry.', code: 'Completion code', codeHint: 'Keep this private until the work is finished. You can recover it securely after reopening the app.', showCode: 'Show completion code', retry: 'Could not finish this action. Please retry.', reviewThanks: 'Thank you — your review was published.', contactPrivacy: 'Contact details can only be shared with the selected provider.', locationUnknown: 'Set your service location to find nearby tasks.', checkingPresence: 'Checking availability…', timeline: { open: 'Notifying nearby providers', accepted: 'Provider selected', en_route: 'Provider travelling', in_progress: 'Work in progress', completion_requested: 'Awaiting confirmation', cancelled: 'Cancelled', expired: 'Expired', disputed: 'Disputed — support review', rejected: 'Task needs changes', draft: 'Draft' } },
  'ur-Latn': { photos: 'Task ki tasveerein', photo: 'Task ki tasveer {{count}}', imageUnavailable: 'Tasveer abhi tayyar nahin ya load nahin hui. Refresh karke dobara koshish karein.', code: 'Kaam mukammal honay ka code', codeHint: 'Kaam poora honay tak code private rakhein. App dobara khol kar bhi code hasil kar sakte hain.', showCode: 'Completion code dikhayein', retry: 'Yeh kaam nahin ho saka. Dobara koshish karein.', reviewThanks: 'Shukriya — aap ka review publish ho gaya.', contactPrivacy: 'Contact details sirf select kiye gaye provider se share ho sakti hain.', locationUnknown: 'Qareebi tasks ke liye apni service location set karein.', checkingPresence: 'Availability check ho rahi hai…', timeline: { open: 'Qareebi providers ko bataya ja raha hai', accepted: 'Provider select ho gaya', en_route: 'Provider raastay mein hai', in_progress: 'Kaam jaari hai', completion_requested: 'Aap ki tasdeeq ka intezar', cancelled: 'Cancel ho gaya', expired: 'Waqt khatam ho gaya', disputed: 'Support masla dekh rahi hai', rejected: 'Task mein tabdeeli chahiye', draft: 'Draft' } },
};

export const flowFixes = {
  en: { ...flow.en, ...jobActions.en },
  'ur-Latn': { ...flow['ur-Latn'], ...jobActions['ur-Latn'] },
};
