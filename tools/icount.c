// counts instructions and cycles (user side) of one thread: icount TID, then prints "instructions cycles ns" for each line on stdin
#include <linux/perf_event.h>
#include <sys/syscall.h>
#include <unistd.h>
#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
static int op(uint32_t type,uint64_t cfg,int tid){struct perf_event_attr a;memset(&a,0,sizeof a);a.type=type;a.size=sizeof a;a.config=cfg;a.exclude_kernel=1;a.exclude_hv=1;return syscall(SYS_perf_event_open,&a,tid,-1,-1,0);}
static uint64_t pmu(const char*p){FILE*f=fopen(p,"r");unsigned long v=0;if(f){fscanf(f,"%lu",&v);fclose(f);}return v;}
static uint64_t rd(int f){uint64_t v=0;if(f>=0)read(f,&v,8);return v;}
int main(int c,char**v){int t=atoi(v[1]);uint64_t k[2]={pmu("/sys/bus/event_source/devices/cpu_core/type"),pmu("/sys/bus/event_source/devices/cpu_atom/type")};int n=k[1]?2:1;int i[2]={-1,-1},y[2]={-1,-1};
for(int q=0;q<n;q++){i[q]=op(PERF_TYPE_HARDWARE,PERF_COUNT_HW_INSTRUCTIONS|(n==2?k[q]<<32:0),t);y[q]=op(PERF_TYPE_HARDWARE,PERF_COUNT_HW_CPU_CYCLES|(n==2?k[q]<<32:0),t);if(i[q]<0){perror("perf");return 1;}}
int s=op(PERF_TYPE_SOFTWARE,PERF_COUNT_SW_TASK_CLOCK,t);char b[64];while(fgets(b,64,stdin)){printf("%lu %lu %lu\n",rd(i[0])+rd(i[1]),rd(y[0])+rd(y[1]),rd(s));fflush(stdout);}return 0;}
