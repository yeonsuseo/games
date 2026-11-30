# games

@dev.rupang 릴스에 나온 게임 모음. https://yeonsuseo.github.io/games/

첫 화면은 종류(내기 게임 · 간단 게임·누가 이길까?·같이 하는 게임 …)별로 보여 줌. 새 게임은 index.html의 `GAMES` 맨 위에 `cat`을 붙여 추가.

게임 원본은 ~/cake-stack, ~/marble-race, ~/penguin-push 에 있고 고치면 여기로 복사해서 push.

내기 게임(bet/): 사다리·돌림판·달팽이. 공통 입력·공유·결과는 bet/bet.js, 각 게임은 bet/<이름>/game.js 의 play(). 결과는 seed로만 정해져 공유 링크(#n=..&b=..&r=..&s=..)를 열면 같은 판이 재생됨.
