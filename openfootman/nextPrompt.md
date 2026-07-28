MatchLive integrates into the main appl page as this using these props :

    case "first_half":
    case "second_half":
      return (
        <MatchLive
          key={stage}
          snapshot={snapshot}
          gameState={gameState}
          userSide={userSide}
          isSpectator={isSpectator}
          importantEvents={importantEvents}
          onSnapshotUpdate={handleSnapshotUpdate}
          onImportantEvent={handleImportantEvent}
          onHalfTime={handleHalfTime}
          onFullTime={handleFullTime}
        />
      );

I need <TemplateLiveMatch to integrate into MatchSimulation.tsx without really chaning the core of MatchSimulation.tsx just like the above

