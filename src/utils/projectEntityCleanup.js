const normalizeArray = (value) => (Array.isArray(value) ? value : []);

const cleanupChapterCharacterRefs = (manuscript, removedCharacterIds) => {
  const chapters = normalizeArray(manuscript);

  if (chapters.length === 0 || removedCharacterIds.size === 0) {
    return {
      nextManuscript: chapters,
      removedChapterRefs: 0,
      changed: false,
    };
  }

  let removedChapterRefs = 0;
  let changed = false;

  const nextManuscript = chapters.map((chapter) => {
    const chapterCharacters = normalizeArray(chapter?.characters);
    if (chapterCharacters.length === 0) {
      return chapter;
    }

    const filteredCharacterIds = chapterCharacters.filter(
      (characterId) => !removedCharacterIds.has(characterId),
    );

    if (filteredCharacterIds.length === chapterCharacters.length) {
      return chapter;
    }

    removedChapterRefs += chapterCharacters.length - filteredCharacterIds.length;
    changed = true;

    return {
      ...chapter,
      characters: filteredCharacterIds,
    };
  });

  return {
    nextManuscript,
    removedChapterRefs,
    changed,
  };
};

const removeProjectCharacters = (
  doc,
  matchCharacter,
  { extraCharacterIds = [] } = {},
) => {
  if (!doc || typeof matchCharacter !== "function") {
    return {
      updatedDoc: doc,
      removedCharacters: [],
      removedCharacterIds: [],
      removedChapterRefs: 0,
      changed: false,
    };
  }

  const characters = normalizeArray(doc.characters);
  const keptCharacters = [];
  const removedCharacters = [];

  characters.forEach((character) => {
    if (matchCharacter(character)) {
      removedCharacters.push(character);
      return;
    }
    keptCharacters.push(character);
  });

  const removedCharacterIds = new Set(
    [...extraCharacterIds, ...removedCharacters.map((character) => character?.id)]
      .filter(Boolean),
  );

  const {
    nextManuscript,
    removedChapterRefs,
    changed: manuscriptChanged,
  } = cleanupChapterCharacterRefs(doc.manuscript, removedCharacterIds);

  if (removedCharacters.length === 0 && !manuscriptChanged) {
    return {
      updatedDoc: doc,
      removedCharacters: [],
      removedCharacterIds: [],
      removedChapterRefs: 0,
      changed: false,
    };
  }

  return {
    updatedDoc: {
      ...doc,
      characters: keptCharacters,
      manuscript: manuscriptChanged ? nextManuscript : doc.manuscript,
    },
    removedCharacters,
    removedCharacterIds: Array.from(removedCharacterIds),
    removedChapterRefs,
    changed: true,
  };
};

const removeProjectPlaces = (doc, matchPlace) => {
  if (!doc || typeof matchPlace !== "function") {
    return {
      updatedDoc: doc,
      removedPlaces: [],
      removedPlaceIds: [],
      changed: false,
    };
  }

  const places = normalizeArray(doc.places);
  const keptPlaces = [];
  const removedPlaces = [];

  places.forEach((place) => {
    if (matchPlace(place)) {
      removedPlaces.push(place);
      return;
    }
    keptPlaces.push(place);
  });

  if (removedPlaces.length === 0) {
    return {
      updatedDoc: doc,
      removedPlaces: [],
      removedPlaceIds: [],
      changed: false,
    };
  }

  return {
    updatedDoc: {
      ...doc,
      places: keptPlaces,
    },
    removedPlaces,
    removedPlaceIds: removedPlaces.map((place) => place?.id).filter(Boolean),
    changed: true,
  };
};

export const removeCharacterFromProjectDoc = (doc, characterId) =>
  removeProjectCharacters(doc, (character) => character?.id === characterId, {
    extraCharacterIds: [characterId],
  });

export const removeImportedCharacterFromProjectDoc = (doc, globalCharacterId) =>
  removeProjectCharacters(
    doc,
    (character) => character?.sourceGlobalId === globalCharacterId,
  );

export const removePlaceFromProjectDoc = (doc, placeId) =>
  removeProjectPlaces(doc, (place) => place?.id === placeId);

export const removeImportedPlaceFromProjectDoc = (doc, globalPlaceId) =>
  removeProjectPlaces(
    doc,
    (place) => place?.sourceGlobalId === globalPlaceId,
  );

