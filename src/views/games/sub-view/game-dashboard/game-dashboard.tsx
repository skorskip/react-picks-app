import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useHistory, useLocation } from 'react-router-dom';
import { Icon } from 'semantic-ui-react';
import { ButtonType, PickButton } from '../../../../common/PickButton/PickButton';
import { GameCard } from '../../../../components/game-card/game-card';
import { GameLoader } from '../../../../components/game-loader/game-loader';
import { UsersPickData } from '../../../../components/users-pick-data/users-pick-data';
import { status } from '../../../../configs/status';
import { selectLeague } from '../../../../controller/league/leagueSlice';
import { selectUser } from '../../../../controller/user/userSlice';
import { addPicks, selectGamesNoPicks, selectTeams, selectUserPickData } from '../../../../controller/week/weekSlice';
import { PickSelected } from '../../../../model/pickSelected/pickSelected';
import { PickRequest } from '../../../../model/postRequests/pickRequest';
import { UserTypeEnum } from '../../../../model/user/user';
import { Pick } from '../../../../model/week/pick';
import { RootState, useAppThunkDispatch } from '../../../../store';
import { getStagedPicksLocal, resetStagedPicksLocal, setStagedPicksLocal } from '../../../../utils/localData';
import { toInt } from '../../../../utils/tools';
import { GameSubmitTime } from '../../components/game-submit-time/game-submit-time';
import './game-dashboard.css';

export const GameDashboard = () => {
    const dispatch = useAppThunkDispatch();
    const user = useSelector(selectUser);
    const teams = useSelector(selectTeams);
    const pickData = useSelector(selectUserPickData);
    const gameLoader = useSelector((state: RootState) => state.week.status);
    const pickStatus = useSelector((state: RootState) => state.week.picksStatus);
    const league = useSelector(selectLeague);
    
    const history = useHistory();
    let { search } = useLocation();
    const query = new URLSearchParams(search);
    const week = toInt(query.get("week"));
    const filter = query.get("status") === "" ? null : query.get("status");
    const isInitialMount = useRef(true);

    const games = useSelector(selectGamesNoPicks).filter(g => {if(!!filter) return g.game_status === filter; else return g});

    const [stagedPicks, setStagedPicks] = useState(getStagedPicksLocal() != null ? getStagedPicksLocal() : [] as Pick[]);

    const teamSelected = (event: PickSelected) => {
        let updated = setStagedPicksLocal(stagedPicks, event);
        setStagedPicks(updated);
    }

    const submitPicks = () => {
        let request = new PickRequest(0,0,0,user.user_id,stagedPicks)
        dispatch(addPicks(request));
    }
    
    const getSubmitClass = () => {
        return (stagedPicks.length > 0 && 
            (week === league.currentWeek || week == null)) ? 
            "submit-container show-submit-button" : "submit-container hide-submit-button"
    };

    const noGameMessage = () => {
        if (filter) return "No games found, clear filters";
        else return "No Games"
    }

    const noGames = games.length === 0 && (
        <div className="no-games-set secondary-color">
            {noGameMessage()}
        </div>
    );

    const gameCards = (games.length > 0) && games.map((game, i) => {
        return(
            <>
                <GameSubmitTime 
                    game={game} 
                    prevGame={games[i - 1]} 
                    user={user}
                />
                <div 
                    key={"game-container-" + game.game_id}
                    className="game-card"
                >
                    <GameCard
                        key={"game-" + game.game_id}
                        game={game}
                        pick={stagedPicks.find(pick => pick.game_id === game.game_id)}
                        user={user}
                        disabled={user.current_season_data.user_type !== UserTypeEnum.PARTICIPANT}
                        editMode={false}
                        remove={false}
                        //@ts-ignore
                        homeTeam={teams.find(team => team.team_id === game.home_team_id)}
                        //@ts-ignore
                        awayTeam={teams.find(team => team.team_id === game.away_team_id)}
                        onDeleteClicked={() => null}
                        onTeamSelected={(event: PickSelected) => teamSelected(event)}
                    />
                    <UsersPickData 
                        game={game}
                        picksData={pickData?.filter(data => data.game_id === game.game_id)}
                    />
                </div>
            </>
        )
    });

    useEffect(() => {
        if(isInitialMount.current) {
            isInitialMount.current = false;
        } else if(!isInitialMount.current && pickStatus === status.COMPLETE) {
            setStagedPicks([]);
            resetStagedPicksLocal();
            history.push("/games/pick");
        }
    },[pickStatus, history]);

    if(gameLoader === status.LOADING) {
        return (<GameLoader height={110} count={8}/>)
    }
    
    return (
        <>
            <div className="games-container page">
                { noGames }
                { gameCards }
            </div>
            <div className={getSubmitClass()}>
                <PickButton 
                    type={ButtonType.PRIMARY}
                    styling="submit-button" 
                    clickEvent={submitPicks}
                    loading={pickStatus === status.LOADING}
                    content={
                        <>
                            <Icon name='send'/> Submit ({stagedPicks.length})
                        </>
                    }
                />
            </div>
        </>
    );
} 