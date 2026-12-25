(() => {
  'use strict';

  const configuredButtons = new WeakSet();

  function validRoom(id) {
    return typeof id === 'string' && id.length <= 128 && /^[a-zA-Z0-9]+(?:[ _-][a-zA-Z0-9]+)*$/.test(id);
  }

  function inviteLink(id) {
    if (!validRoom(id)) return '';
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('room', id);
    return url.href;
  }

  window.ArcadeInvites = {
    setupShare(button, getRoom, report) {
      if (configuredButtons.has(button)) return;
      configuredButtons.add(button);
      button.textContent = 'SHARE INVITE';
      const field = document.createElement('input');
      field.className = 'invite-link';
      field.readOnly = true;
      field.hidden = true;
      field.setAttribute('aria-label', 'Shareable invite link');
      field.style.cssText = 'width:100%;margin-top:8px;padding:8px;font-size:14px;';
      field.addEventListener('focus', () => field.select());
      button.parentElement.appendChild(field);
      const updateLink = () => {
        const link = inviteLink(getRoom());
        field.value = link;
        field.hidden = !link;
      };
      const roomLabel = document.getElementById('roomCode');
      if (roomLabel) new MutationObserver(updateLink).observe(roomLabel, {childList:true, characterData:true, subtree:true});
      updateLink();
      button.addEventListener('click', async () => {
        const link = inviteLink(getRoom());
        if (!link) { report('Create a room first.'); return; }
        if (navigator.share) {
          try {
            await navigator.share({title: 'Arcade game invite', text: 'Join my Arcade lobby!', url: link});
            report('Invite shared.');
            return;
          } catch (error) {
            if (error.name === 'AbortError') return;
          }
        }
        try {
          await navigator.clipboard.writeText(link);
          report('Invite link copied. Send it to your partner.');
        } catch {
          field.value = link;
          field.hidden = false;
          field.focus();
          field.select();
          report('Copy the selected invite link and send it to your partner.');
        }
      });
    },
    joinFromLink(input, joinButton, report) {
      const id = new URLSearchParams(location.search).get('room');
      if (id === null) return;
      if (!validRoom(id)) { report('This invite link is invalid. Ask for a new one.'); return; }
      input.value = id;
      report('Invite received. Connecting to the lobby…');
      joinButton.click();
    }
  };
})();
